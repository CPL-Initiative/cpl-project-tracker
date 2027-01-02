-- declared-rows: public.kb_curation 391 max
-- 391 rows for 293 local subject codes at 105 colleges, 2399 credit courses, each code filed under its common subject (S881).
-- Sam's yes: Sam, January 1, 2027, 8:14 PM PT, in session, to "Should I file all 391 subject listings as recommended?": "Yes all"
-- The file refuses, with nothing written, if a row still holds the unfilled token: the last statement but one reads it back inside the transaction.
--   Batch 5, 10 rows, 108 credit courses:
--     SMED    Sports Medicine under ATTR, 10 credit courses: college_of_the_sequoias
--     WDTEC   Wood Technology under WWKC, 18 credit courses: laney
--     LARAZ   La Raza Studies under ETHN, 12 credit courses: contra_costa
--     AGS     Agriculture Science under AGRI, 10 credit courses: butte
--     GAD     Game Art & Design under MULT, 9 credit courses: los_angeles_city
--     IPP     Interpreter Preparation under SLNG, 9 credit courses: mt_san_jacinto
--     MEDAS   Medical Assisting under HTEC, 12 credit courses: merritt
--     SURVY   Surveying under ENSP, 10 credit courses: sacramento_city
--     GAD     Game Design under MULT, 9 credit courses: rio_hondo
--     HT      Histotechnology under HTEC, 9 credit courses: mt_san_antonio
--   Batch 6, 10 rows, 98 credit courses:
--     GEOS    Geological Sciences under GEOL, 8 credit courses: chabot
--     BSM     Business Supervision and Management under MGMT, 14 credit courses: ohlone
--     MAP     Medical Administrative Professional under HTEC, 13 credit courses: miracosta
--     HCT     Health Care Technology under HTEC, 10 credit courses: city_of_san_francisco
--     PRPLTEK Process Plant Technology under IMNT, 10 credit courses: los_angeles_trade_technical
--     AUD     Audio Production under MUSC, 9 credit courses: mt_san_jacinto
--     ELTRN   Electrician Trainee under ELEC, 9 credit courses: american_river
--     MOA     Medical Office Assistant under HEIT, 9 credit courses: lake_tahoe_community
--     ESYS    Electronic Systems Technology under ELET, 8 credit courses: chabot
--     PHST    Philippine Studies under ETHS, 8 credit courses: city_of_san_francisco
--   Batch 7, 10 rows, 78 credit courses:
--     BARB    Barbering under BARB, 7 credit courses: long_beach_city
--     EDIT    Educational Instructional Technology under EDTC, 7 credit courses: evergreen_valley
--     ELET    Electrical under ELET, 7 credit courses: lemoore
--     MM      Maintenance Mechanics under IMNT, 7 credit courses: lemoore
--     MEDS    Medical Science under HTEC, 11 credit courses: bakersfield
--     MLTT    Medical Laboratory Technician Training under HTEC, 9 credit courses: san_diego_miramar
--     AOM     Administrative Office Management under BSOT, 8 credit courses: merced
--     MANGT   Management and Supervision under MGMT, 8 credit courses: los_medanos
--     MST     Marine Studies under BIOL, 7 credit courses: oxnard
--     SPECH   Speech under COMM, 7 credit courses: yuba
--   Batch 8, 10 rows, 94 credit courses:
--     DRON    Drone Technology under UASY, 6 credit courses: merced
--     GAD     Game Art and Design under MULT, 6 credit courses: west_los_angeles
--     HIM     Health Information Management under HEIT, 6 credit courses: butte
--     SORL    Sustainable Outdoor Recreation Leadership under RECR, 6 credit courses: cerro_coso_community
--     MARA    Marine Activities under TRNS, 20 credit courses: orange_coast
--     MEDTEC  Medical Technology under HTEC, 15 credit courses: folsom_lake
--     HLTOC   Health Professions and Occupations under HLTH, 13 credit courses: merritt
--     INHL    Integrative Health under HLTH, 8 credit courses: orange_coast
--     NPD     New Product Development under MANU, 7 credit courses: cerritos
--     RAILR   Railroad Operations under TRNS, 7 credit courses: sacramento_city
--   Batch 9, 10 rows, 69 credit courses:
--     REC     Recreation under RECR, 6 credit courses: allan_hancock
--     CMPST   Composites under PLST, 5 credit courses: palomar
--     COM     Communication under COMM, 5 credit courses: coalinga
--     ED      Education/Teacher Preparation under EDUC, 5 credit courses: mt_san_jacinto
--     ESHP    Entrepreneurship under BUSI, 5 credit courses: santa_rosa_junior
--     G       Geology under GEOL, 5 credit courses: college_of_the_desert
--     ENG TEK Engineering Technician under ENGT, 12 credit courses: east_los_angeles
--     GAD     Game Art & Design under MULT, 9 credit courses: los_angeles_trade_technical
--     WOD     Woodworking under WWKC, 9 credit courses: mendocino
--     AHS     Allied Health Sciences under HLTH, 8 credit courses: foothill
--   Batch 10, 10 rows, 57 credit courses:
--     MCOMM   Mass Communications under BRDC, 8 credit courses: yuba
--     BC      Business Computing under BSOT, 7 credit courses: coastline_community
--     HLSC    Health Science under HLTH, 7 credit courses: pasadena_city
--     SWM     Solid Waste Management under ENVS, 7 credit courses: los_angeles_trade_technical
--     ESTM    Solar Photovoltaics (Pv) Systems and Markets under HVAC, 6 credit courses: skyline
--     AQUA    Aquaculture under AGPR, 5 credit courses: college_of_the_redwoods
--     M/SVN   Management & Supervision under MGMT, 5 credit courses: laney
--     CISGAME Computer Information Systems: Game Development under COMP, 4 credit courses: chaffey
--     COM     Communication under COMM, 4 credit courses: lemoore
--     IETMECH Industrial Electrical Technology: Mechatronics under ELMT, 4 credit courses: chaffey
--   Batch 11, 10 rows, 53 credit courses:
--     OCED    Occupational Education under WEXP, 4 credit courses: solano_community
--     ORTH    Orthopedic Technology under HTEC, 4 credit courses: rio_hondo
--     ZEVTEC  Zero Emissions Vehicle Technology under DIES, 4 credit courses: palomar
--     WELL    Wellness under HTEC, 10 credit courses: fullerton
--     RDIO    Radio under BRDC, 8 credit courses: rio_hondo
--     COM     Communications under BRDC, 5 credit courses: lake_tahoe_community
--     PEH     Physical Education-Health under HLTH, 5 credit courses: lake_tahoe_community
--     TCED    Technical Education under OSHA, 5 credit courses: rio_hondo
--     IMT     Industrial Mechanics Tech under IMNT, 4 credit courses: coalinga
--     INFO    Information Studies under LIBR, 4 credit courses: santa_ana
--   Batch 12, 10 rows, 31 credit courses:
--     NAT     Nursing Assistant Training under HTEC, 4 credit courses: reedley
--     CHEMT   Analytical Chemistry Technician under CHEM, 3 credit courses: modesto_junior
--     CRES    Conflict Resolution under PCST, 3 credit courses: san_diego_city
--     HEP     Honors Enrichment Program with no common subject, 3 credit courses: mt_san_jacinto
--     PSYTCH  Psychiatric Technology under NURP, 3 credit courses: san_bernardino_valley
--     RED     Real Estate Development under REAL, 3 credit courses: college_of_the_desert
--     REHT    Rehabilitation Aide under RHAB, 3 credit courses: clovis_community
--     SPE     Speech under COMM, 3 credit courses: palo_verde
--     SPECH   Communication under COMM, 3 credit courses: woodland_community
--     SPWG    Stationary Power Generation under DIES, 3 credit courses: citrus
--   Batch 13, 10 rows, 76 credit courses:
--     VIRT    Virtual Office under BSOT, 3 credit courses: merced
--     PDS     Professional Development Studies under MGMT, 24 credit courses: cuesta
--     GPM     Games and Playable Media under MULT, 12 credit courses: el_camino
--     BARB    Barbering under BARB, 8 credit courses: skyline
--     ST MAIN Street Maintenance under CNST, 8 credit courses: los_angeles_trade_technical
--     ES/S    Exercise Science/Specialized under PEDS, 6 credit courses: southwestern
--     HLC     Health Care under HLTH, 5 credit courses: santa_rosa_junior
--     PV      Photovoltaic Systems under HVAC, 4 credit courses: santa_monica
--     LIS     Library Information Studies under LIBR, 3 credit courses: college_of_alameda
--     OPMAINT Engineer-Operator/Maintenance under IMNT, 3 credit courses: los_angeles_trade_technical
--   Batch 14, 10 rows, 21 credit courses:
--     WOOD    Woodworking under WWKC, 3 credit courses: bakersfield
--     AET     Agriculture Engineering Tech under AGEN, 2 credit courses: coalinga
--     AGVIT   Ag – Viticulture under AGPR, 2 credit courses: shasta
--     BUSEN   Business Entrepreneurship under BUSI, 2 credit courses: diablo_valley
--     CET     Computers & Electronics Tech under ELET, 2 credit courses: college_of_the_redwoods
--     CINA    Cinema Arts under FTVE, 2 credit courses: college_of_the_sequoias
--     DIME    User Experience Design under MULT, 2 credit courses: lemoore
--     DSCI    Data Science under MATH, 2 credit courses: rio_hondo
--     G       Geology under GEOL, 2 credit courses: copper_mountain
--     GAD     Game Art & Design under MULT, 2 credit courses: east_los_angeles
--   Batch 15, 10 rows, 46 credit courses:
--     LEARN   Learning and Academic Resources under LSKL, 2 credit courses: long_beach_city
--     MIL     Military Science under MILS, 2 credit courses: riverside_city
--     REC     Recreational Leadership under RECR, 2 credit courses: antelope_valley
--     ELIC    English Language Instruction for College under ESOL, 9 credit courses: modesto_junior
--     SRM     Sustainable Resource Management under ENVS, 8 credit courses: irvine_valley
--     ELECL   Power Line Mech Trne under ELEC, 6 credit courses: los_angeles_trade_technical
--     INFO    Information Studies under LIBR, 5 credit courses: santiago_canyon
--     ALR     Reading (Academic Literacy and Reading) under READ, 4 credit courses: norco
--     MB      Medical Billing under HEIT, 4 credit courses: allan_hancock
--     SCA     Supply Chain Automation under MANU, 4 credit courses: norco
--   Batch 16, 10 rows, 21 credit courses:
--     SP      Speech under COMM, 4 credit courses: copper_mountain
--     ALLH    Allied Health under HTEC, 3 credit courses: merced
--     ALR     Academic Literacy and Reading under READ, 2 credit courses: moreno_valley
--     ARTV    Art - Video under FTVE, 2 credit courses: monterey_peninsula
--     CCE     Civic Engagement and Community-Based Learning under IDST, 2 credit courses: college_of_the_canyons
--     ENSCI   Environmental Sciences under BIOL, 2 credit courses: modesto_junior
--     MCOM    Radio, TV, Film under FTVE, 2 credit courses: coastline_community
--     PG      Personal Growth under COUN, 2 credit courses: oxnard
--     AGAG    Agriculture: General Subjects under AGRI, 1 credit course: mt_san_antonio
--     AGSA    Ag – Sustainable Agriculture under AGPR, 1 credit course: shasta
--   Batch 17, 10 rows, 10 credit courses:
--     ANPH    Anatomy and Physiology under BIOL, 1 credit course: moorpark
--     ANPH    Anatomy/Physiology under BIOL, 1 credit course: ventura
--     APIS    Asian American and Pacific Islander Studies under ETHS, 1 credit course: mt_san_antonio
--     BCTT    Building Construction Trade Technology under CNST, 1 credit course: barstow_community
--     BEERST  Beer Studies under HOSP, 1 credit course: college_of_the_canyons
--     BRS     Border Studies under ETHN, 1 credit course: oxnard
--     BSEN    Business English under BUSI, 1 credit course: city_of_san_francisco
--     BSICSKL Basic Skills under COUN, 1 credit course: los_angeles_pierce
--     BSMA    Business Mathematics under MATH, 1 credit course: city_of_san_francisco
--     BUAA    Business – Administrative under BSOT, 1 credit course: copper_mountain
--   Batch 18, 10 rows, 10 credit courses:
--     CISHDSP Computer Information Systems Hardware under ITIS, 1 credit course: chaffey
--     CISM    Computer Information Systems: Management under ITIS, 1 credit course: mt_san_antonio
--     CIVIL   Civilization under HUMA, 1 credit course: san_joaquin_delta
--     CLAS    Classics under CLAS, 1 credit course: city_of_san_francisco
--     COLSK   College Skills under COUN, 1 credit course: modesto_junior
--     DIST    Distance under COUN, 1 credit course: cuesta
--     ENST    Environmental Technology under ENVS, 1 credit course: santa_rosa_junior
--     ENV     Environmental Design under ARCH, 1 credit course: los_angeles_harbor
--     ENV     Environmental Design under ARCH, 1 credit course: los_angeles_trade_technical
--     FAMLF   Family Life under FCSH, 1 credit course: modesto_junior
--   Batch 19, 10 rows, 10 credit courses:
--     HEALTH SCIENCE (HSCI) Health Science under HLTH, 1 credit course: san_jose_city
--     HEALTH SCIENCES (HSCI) Health Sciences under HLTH, 1 credit course: san_jose_city
--     HLE     Health Education under HLTH, 1 credit course: santa_rosa_junior
--     HUMSR   Social Work and Human Services under COUN, 1 credit course: modesto_junior
--     INDE    Industrial Engineering under MATH, 1 credit course: cerro_coso_community
--     LI S    Library Information Skills under LIBR, 1 credit course: city_of_san_francisco
--     LIR     Library & Information Resource under LIBR, 1 credit course: santa_rosa_junior
--     LIS     Library & Information Studies under LIBR, 1 credit course: college_of_the_desert
--     METL    Metallurgy under METL, 1 credit course: fullerton
--     MS      Marine Science under GEOL, 1 credit course: irvine_valley
--   Batch 20, 10 rows, 10 credit courses:
--     MTLGY   Metallurgy under METL, 1 credit course: glendale_community
--     OFF MCH Office Machines under BSOT, 1 credit course: los_angeles_trade_technical
--     OFFT    Office Technology under BSOT, 1 credit course: porterville
--     OSHA    Occupational Safety Health Administration under OSHA, 1 credit course: long_beach_city
--     OTEC    Office Technology under BSOT, 1 credit course: mt_san_jacinto
--     PEFI    Physical Education Fitness under KINE, 1 credit course: college_of_the_siskiyous
--     RISE    Rise under COUN, 1 credit course: sierra
--     SJST    Social Justice Studies under ETHS, 1 credit course: west_valley
--     TECALC  Technical Calculations under MATH, 1 credit course: san_bernardino_valley
--     TECM    Technical Mathematics under MATH, 1 credit course: bakersfield
--   Remaining listings, 221 rows, 1574 credit courses:
--     ENVST   Environmental Management & Technology under ENVS, 45 credit courses: merritt
--     WFTL    Wildland Fire Logistics under FIRE, 32 credit courses: allan_hancock
--     ALTW    Adaptive Learning: Transition to Work under DSPS, 28 credit courses: foothill
--     DEVSER  Developmental Services under DSPS, 20 credit courses: fresno_city
--     FACS    The Nanny Profession under FCSH, 19 credit courses: grossmont
--     IXD     Interaction Design under MULT, 19 credit courses: santa_monica
--     MIDW    Midwifery under HLTH, 19 credit courses: cerro_coso_community
--     OENG    Operating Engineers under CNST, 19 credit courses: rio_hondo
--     BCAS    Black Contractor's Association Studies under CARP, 18 credit courses: san_diego_city
--     DEVSER  Developmental Services under DSPS, 17 credit courses: madera
--     DRD     Disability Resources Departmnt under DSPS, 14 credit courses: santa_rosa_junior
--     DEVSER  Developmental Services under DSPS, 13 credit courses: reedley
--     TIS     Translation and Interpretation under CINT, 12 credit courses: santa_barbara_city
--     ACDV    Academic Development under LSKL, 11 credit courses: bakersfield
--     MM      Maintenance Mechanic under IMNT, 11 credit courses: madera
--     STEM    Science, Technology, Engineering & Math under IDST, 11 credit courses: citrus
--     CSKL    College Skills under COUN, 10 credit courses: santa_rosa_junior
--     DLIT    Digital Literacy under ITIS, 10 credit courses: evergreen_valley
--     PGT     Power Generation Technology under ENGT, 9 credit courses: lassen
--     ACCS    Access under DSPS, 8 credit courses: mt_san_antonio
--     PDSS    Personal Dev-Success Services under DSPS, 8 credit courses: grossmont
--     CO TECH Computer Technology under ELET, 7 credit courses: los_angeles_city
--     EDAC    Educational Access under DSPS, 7 credit courses: skyline
--     MERT    Media and Entertainment Technology under MULT, 7 credit courses: victor_valley
--     Q CNTRL Quality Control under MANU, 7 credit courses: los_angeles_southwest
--     REC     Recreation and Leisure Studies under RECR, 7 credit courses: southwestern
--     DISABLED STUDENTS PROGRAMS AND SERVICES (DSPS) Disabled Students Programs and Services under DSPS, 6 credit courses: san_jose_city
--     IAT     Industrial Automation under MANU, 6 credit courses: moreno_valley
--     SPECI   Special Instruction under DSPS, 6 credit courses: allan_hancock
--     BUSOT   Business Office Technology under BSOT, 5 credit courses: glendale_community
--     HTEL    Hotel Management under HOSP, 5 credit courses: orange_coast
--     IMVR    Immersive Media Virtual Reality under MULT, 5 credit courses: orange_coast
--     LBRY    Library Skills under LIBR, 5 credit courses: allan_hancock
--     LSP     Library Science under LSKL, 5 credit courses: ohlone
--     EA      Educational Assistance under DSPS, 4 credit courses: crafton_hills
--     SKDV    Skill Development under LSKL, 4 credit courses: sierra
--     ALLH    Allied Health under HTEC, 3 credit courses: san_diego_mesa
--     CFT     Composite and Fabrication Technology under PLST, 3 credit courses: orange_coast
--     DMPR    Digital Media Production under MULT, 3 credit courses: san_diego_city
--     HESC    Health Sciences under HLTH, 3 credit courses: grossmont
--     INS     Instructional Support under LSKL, 3 credit courses: mission
--     LART    Language Arts under ENGL, 3 credit courses: de_anza
--     LIBST   Library Studies under LIBR, 3 credit courses: contra_costa
--     NSC     Nursing Science Clinical under HTEC, 3 credit courses: palo_verde
--     PUBSR   Public Service Education under KINE, 3 credit courses: contra_costa
--     ADAP    Kinesiology – Adaptive Physical Education under PEDS, 2 credit courses: skyline
--     AF      Aerospace Studies under MILS, 2 credit courses: ohlone
--     AUDI    Audio Production & Engineering under MUSC, 2 credit courses: san_diego_miramar
--     CAO     Computer Applications under BSOT, 2 credit courses: lake_tahoe_community
--     CISA    Computer Information Sciences - Applications under ITIS, 2 credit courses: folsom_lake
--     COLLEGE College under COUN, 2 credit courses: east_los_angeles
--     EGR     Engineering under ENGR, 2 credit courses: mendocino
--     ELED    Elementary Education under EDUC, 2 credit courses: west_valley
--     FA      Fine Arts under ARTS, 2 credit courses: saddleback
--     FLNG    Foreign Language under FLNG, 2 credit courses: pasadena_city
--     LEARN   Learning and Development under LSKL, 2 credit courses: yuba
--     LIBS    Library Studies under LIBR, 2 credit courses: chabot
--     LTAT    Learning, Tutoring, and Academic Technology under LSKL, 2 credit courses: folsom_lake
--     RDG     Reading under READ, 2 credit courses: college_of_the_desert
--     TELV    Television/Video Communications under FTVE, 2 credit courses: santiago_canyon
--     ARTZ    Art: Special Studio Arts under ARTS, 1 credit course: mt_san_antonio
--     ASIAN   Studies under ASAM, 1 credit course: los_angeles_valley
--     ATHM    Athletics Intercollegiate Men under KINE, 1 credit course: evergreen_valley
--     BARB    Barbering under BARB, 1 credit course: barstow_community
--     BLDGM   Maintenance Systems under IMNT, 1 credit course: merritt
--     CARDEV  Career Development under COUN, 1 credit course: victor_valley
--     CHC     College Life under COUN, 1 credit course: crafton_hills
--     CMS     Electronic Field Production under FMED, 1 credit course: lassen
--     CO TECH Computer Technology under ELET, 1 credit course: los_angeles_southwest
--     COL     College Strategies under COUN, 1 credit course: moorpark
--     COLLEGE College under COUN, 1 credit course: los_angeles_southwest
--     COMDE   Community Leadership Development under COUN, 1 credit course: sacramento_city
--     COMPC   Computer Applications under BSOT, 1 credit course: allan_hancock
--     CONTCH  Construction Technology under CNST, 1 credit course: victor_valley
--     DESGN   Design under DRAF, 1 credit course: evergreen_valley
--     DISP    Public Safety Dispatcher under PUBS, 1 credit course: evergreen_valley
--     DRA     Acting under THTR, 1 credit course: lassen
--     EDAC    Educational Access under DSPS, 1 credit course: foothill
--     EDTC    Educational Technologies under EDTC, 1 credit course: allan_hancock
--     EDTC    Educational Technology under EDTC, 1 credit course: taft
--     ENGLB   English - Laboratory under ENGL, 1 credit course: sacramento_city
--     ENRTE   Entrepreneurship under BUSI, 1 credit course: glendale_community
--     ENV     Environmental Technology under ENVS, 1 credit course: glendale_community
--     ENVSTDS Studies under BIOL, 1 credit course: los_angeles_valley
--     FLNG    Foreign Language under FLNG, 1 credit course: solano_community
--     FOLK    Folk under DANC, 1 credit course: lassen
--     GR      Graphics under ARTS, 1 credit course: moorpark
--     HEALTH SCIENCES Health Sciences under HLTH, 1 credit course: college_of_the_desert
--     HHA     Home Health Aide under HTEC, 1 credit course: copper_mountain
--     HISTH   History Honors under HIST, 1 credit course: victor_valley
--     HLCR    Health Careers under HLTH, 1 credit course: allan_hancock
--     ICC     Information Competency under LIBR, 1 credit course: cerro_coso_community
--     II      Individualized Instruction under LSKL, 1 credit course: evergreen_valley
--     INDS    Science Technology Engineering and Math under IDST, 1 credit course: sacramento_city
--     KAQUA   Kinesiology Aquatics under KINE, 1 credit course: santa_rosa_junior
--     LBAS    Liberal Arts and Sciences under IDST, 1 credit course: san_diego_city
--     LIBRARY STUDIES (LIB) Library Studies under LIBR, 1 credit course: san_jose_city
--     LIS     Library Information Studies under LIBR, 1 credit course: berkeley_city
--     LIS     Library and Information Science under LIBR, 1 credit course: butte
--     LIS     Library Information Studies under LIBR, 1 credit course: merritt
--     LM      Life Management under FCSH, 1 credit course: butte
--     LPPS    Law, Public Policy, and Society under LEGL, 1 credit course: san_bernardino_valley
--     MESA    Mathematics, Engineering & Science Achievement under COUN, 1 credit course: college_of_the_desert
--     NA      Nurse Assistant under HTEC, 1 credit course: copper_mountain
--     NRA     Nursing- Aide under HTEC, 1 credit course: santa_rosa_junior
--     NRSA    Nursing Assistant under HTEC, 1 credit course: sierra
--     OA      Office Administration under BSOT, 1 credit course: glendale_community
--     ORA     Oracle under ITIS, 1 credit course: mt_san_jacinto
--     PAP     Physician Assistant Preparation under HTEC, 1 credit course: mt_san_antonio
--     PDEO    Personal Development under COUN, 1 credit course: grossmont
--     PHCA    Personal Health Care Assistant under HTEC, 1 credit course: pasadena_city
--     PHEACJUD Physical Education under KINE, 1 credit course: chabot
--     RESPIRATORY THERAPY Respiratory Therapy under RSPT, 1 credit course: victor_valley
--     SCI     Science – General Studies under PHSC, 1 credit course: santa_monica
--     SKLDV   Skills Development under DSPS, 1 credit course: columbia
--     SOLR    Solar under HVAC, 1 credit course: san_diego_city
--     SOWO    Social Work under COUN, 1 credit course: crafton_hills
--     SPCOM   Speech Communication under COMM, 1 credit course: allan_hancock
--     STUGOV  Student Activities under COUN, 1 credit course: santa_monica
--     T ED    Technical Mathematics under MATH, 1 credit course: glendale_community
--     TMAT    Technical Mathematics under MATH, 1 credit course: el_camino
--     VESL    Vocational English as a Second Language under ESOL, 1 credit course: madera
--     VNPT    Vocational Nursing and Psych T under NURP, 1 credit course: coalinga
--     VOCB    Vocabulary under ENGL, 1 credit course: rio_hondo
--     WGSS    Women's Gender & Sexuality Studies under WMST, 1 credit course: reedley
--     CA      Computer Applications under ITIS, 22 credit courses: antelope_valley
--     DM      Diesel Mechanics under DIES, 11 credit courses: ventura
--     FN      Foods & Nutrition under FDNT, 9 credit courses: coastline_community
--     OT      Orthopedic Technology under HTEC, 11 credit courses: grossmont
--     AT      Aviation & Transportation under AVIA, 41 credit courses: glendale_community
--     HOSP    Hospitality under HOSP, 7 credit courses: rio_hondo
--     FS      Family Studies under FCSH, 6 credit courses: grossmont
--     HOSP    Hospitality under HOSP, 6 credit courses: cuesta
--     HOSP    Hospitality under HOSP, 4 credit courses: bakersfield
--     FN      Foods and Nutrition under FDNT, 2 credit courses: clovis_community
--     HOSP    Hospitality Management under HOSP, 2 credit courses: clovis_community
--     HOSP    Hospitality under HOSP, 2 credit courses: copper_mountain
--     OT      Office Technology under BSOT, 2 credit courses: clovis_community
--     GLST    (no printed name) under SOCS, 1 credit course: american_river
--     NS      Natural Science under ENGR, 3 credit courses: orange_coast
--     CHEMH   Chemistry Honors under CHEM, 1 credit course: victor_valley
--     LS      Learning Strategies under COUN, 1 credit course: de_anza
--     OT      Occupational Therapy under OCTA, 1 credit course: santa_monica
--     CTRP    Court Reporting under CTRP, 44 credit courses: cypress
--     PLUMB   Apprenticeship – Plumbing under PLMB, 37 credit courses: american_river
--     ENGT    Engineering Design Technology under ENGT, 29 credit courses: cerritos
--     CTRP    Court Reporting under CTRP, 25 credit courses: taft
--     PLUMB   Plumbing under PLMB, 25 credit courses: diablo_valley
--     BUSN    Business Administration under BUSI, 28 credit courses: west_valley
--     BUSN    Business under BUSI, 20 credit courses: las_positas
--     AIS     American Indian Studies under ETHA, 35 credit courses: palomar
--     CART    Culinary Arts under CULN, 24 credit courses: college_of_the_desert
--     COMP    Computer Science under COMP, 24 credit courses: bakersfield
--     EMLS    English for Multilingual Students under ESOL, 24 credit courses: santa_rosa_junior
--     ENGT    Engineering Technology under ENGT, 16 credit courses: cypress
--     COSA    Computer & Office Studies, Application Software under BSOT, 20 credit courses: long_beach_city
--     EET     Electrical/Electronics Technology under ELCT, 16 credit courses: diablo_valley
--     ENGT    Engineering Technology under ENGT, 15 credit courses: rio_hondo
--     AIS     Applications & Information Systems under BSOT, 22 credit courses: college_of_the_desert
--     E/ET    Electricity / Electronics Technology under ELEC, 18 credit courses: laney
--     COMP    Computer Programming and Information Systems under COMP, 14 credit courses: columbia
--     COMP    Computer Applications and Office Management under BSOT, 16 credit courses: santa_barbara_city
--     COMP    Computer under COMP, 11 credit courses: college_of_the_sequoias
--     EET     Electronics & Electrical Tech under ELCT, 11 credit courses: cuesta
--     ENGT    Engineering Technology under ENGT, 12 credit courses: moorpark
--     COMP    Computer Science under COMP, 12 credit courses: college_of_marin
--     ENP     Entrepreneurship under BUSI, 10 credit courses: riverside_city
--     ENP     Entrepreneurship under BUSI, 8 credit courses: moreno_valley
--     ENP     Entrepreneurship under BUSI, 8 credit courses: norco
--     FAME    Advanced Manufacturing under MANU, 7 credit courses: reedley
--     ET      Electrician Training under ELEC, 10 credit courses: college_of_the_sequoias
--     COMP    Programming Concepts and Methodologies - C# under COMP, 6 credit courses: lemoore
--     BUSN    Business under BUSI, 16 credit courses: taft
--     READ    Reading under READ, 14 credit courses: santiago_canyon
--     EET     Electrical Engineering Technology under ELCT, 5 credit courses: east_los_angeles
--     EMLS    English for Multilingual Students under ESOL, 11 credit courses: bakersfield
--     READ    Reading under READ, 8 credit courses: fullerton
--     READ    Reading under READ, 8 credit courses: long_beach_city
--     READ    Reading under READ, 6 credit courses: cerritos
--     CART    Commercial Art under ARTD, 5 credit courses: victor_valley
--     AIS     American Indigenous Studies under ETHA, 2 credit courses: imperial_valley
--     ENGT    Engineering Technology under ENGT, 2 credit courses: mt_san_antonio
--     EMLS    English for Multilingual Students under ESOL, 9 credit courses: santa_ana
--     READ    Reading under READ, 6 credit courses: palomar
--     READ    Reading under READ, 4 credit courses: mt_san_antonio
--     READ    Reading under READ, 3 credit courses: imperial_valley
--     READ    Reading under READ, 3 credit courses: modesto_junior
--     RD      Reading under READ, 2 credit courses: irvine_valley
--     READ    Reading under READ, 2 credit courses: miracosta
--     READ    Reading and Study Skills under READ, 2 credit courses: rio_hondo
--     EET     Engineering, Electrical Technology under ELCT, 1 credit course: west_los_angeles
--     CALJA   Cal-JACs Firefighter Apprenticeship under FIRE, 78 credit courses: american_river
--     APPR    Apprenticeship under AUTB, 22 credit courses: college_of_alameda
--     READ    Reading under READ, 20 credit courses: cabrillo
--     EMLS    English for Multi-Lingual Students under ESOL, 13 credit courses: fresno_city
--     ENGT    Engineering Technology under ENGT, 13 credit courses: college_of_the_desert
--     COMP    Computer Science under COMP, 9 credit courses: contra_costa
--     DSPS    Disabled Students under DSPS, 9 credit courses: college_of_the_desert
--     DSPS    Disability Support Programs and Services under DSPS, 8 credit courses: san_diego_city
--     DSPS    Disability Services & Programs for Students under DSPS, 7 credit courses: city_of_san_francisco
--     DSPS    Disabled Students Programs and Services under DSPS, 5 credit courses: butte
--     READ    Reading and Literacy under READ, 5 credit courses: san_bernardino_valley
--     READ    Reading under READ, 4 credit courses: allan_hancock
--     READ    Reading under READ, 4 credit courses: de_anza
--     DSPS    Disability Support Programs and Services under DSPS, 3 credit courses: san_diego_mesa
--     READ    Reading under READ, 3 credit courses: oxnard
--     READ    English - Reading under READ, 3 credit courses: santa_ana
--     DSPS    Disability Support Programs and Services under DSPS, 2 credit courses: mt_san_antonio
--     DSPS    Disability Services and Programs under DSPS, 2 credit courses: santa_barbara_city
--     EMLS    English for Multilingual Students under ESOL, 2 credit courses: cerritos
--     READ    Reading and Study Skills under READ, 2 credit courses: crafton_hills
--     READ    Reading under READ, 2 credit courses: lassen
--     CART    Creative Arts under ARTS, 1 credit course: long_beach_city
--     COMP    Obj-Oriented Prgrm DE under COMP, 1 credit course: skyline
--     DSPS    Disability Support Programs and Services under DSPS, 1 credit course: san_diego_miramar
--     ELS     English Language Skills under ESOL, 1 credit course: victor_valley
--     HS      Homeland Security Admin under COUN, 1 credit course: long_beach_city
--     INF     Food Service Sanitation under CULN, 1 credit course: mission
--     READ    Reading under READ, 1 credit course: college_of_the_redwoods
--     READ    Reading under READ, 1 credit course: cypress
--     READ    Reading under READ, 1 credit course: yuba
--   Nurse aide codes, 10 rows, 33 credit courses:
--     NUAS    Nursing Assistant under HTEC, 3 credit courses: barstow_community
--     NAST    Nursing Assistant under HTEC, 3 credit courses: cuesta
--     NNA     Nursing Assistant under HTEC, 6 credit courses: riverside_city
--     CNA     Certified Nursing Assistant under HTEC, 3 credit courses: santa_barbara_city
--     CNA     Certified Nursing Assistant under HTEC, 7 credit courses: southwestern
--     NRS HCA Nursing Health Care Ancillaries under HTEC, 1 credit course: los_angeles_city
--     NRS HCA Nursing-Health Care Ancillaries under HTEC, 2 credit courses: los_angeles_harbor
--     NRS HCA Nursing-Health Care Ancillaries under HTEC, 3 credit courses: los_angeles_mission
--     NRS HCA Nursing-Health Care Ancillaries under HTEC, 3 credit courses: los_angeles_southwest
--     NURSE   Nursing under HTEC, 2 credit courses: columbia
-- The rows are COBIx's staged files (#3358), batches 5 to 20 and the remaining listings; the sha256 of each refile.sql:
--   batch 5             830c0ac71104b22e4b4f82d922a35c5ba0942023567dd716ae296c00e195c834
--   batch 6             37d58688cff75067ca5f8cee2f28e860649ae38c22450f26f825aceb3a17a0e7
--   batch 7             4883b698f99986996c1f0899c0681f2c5aa09b7256476d1f4a195a1076e98bbe
--   batch 8             2f30c73059302ab5a5f6fff7b833f00da07b7377254b9e7b22e84af75b586d69
--   batch 9             3b417f06192808850c77bef8964d6019e359287e943244e16b47a792643fb32e
--   batch 10            0b9688b31157333cdc5db720c928e384a7de30480c4bf6e3cd7010cee66cc6c4
--   batch 11            6f28a025b88d5f6e7ae5523ae2d7faba484bfd9826dec108e9cd44d2a6e74d8d
--   batch 12            8bec7b20d713bf556b2d8a32f39c6f96a01faf5a19352ea90249e602c795c382
--   batch 13            5e86738d73ad49a6360deeec6c290a05eb4dbe03eb4bea5a1666701360a0be0a
--   batch 14            6c4aac476e2e7baadf4ab2e9039358444afb5077f1dc7c46c11fdf161aa5e6d7
--   batch 15            86a94597a6fda753f53df5851628b620fecffe14f39082e8fc48ec5f57ba3342
--   batch 16            c4dc571876e3e110fbc63c6dd50fd9f1ac5a59798b60bac75f39f2cffa302321
--   batch 17            c71e17aacd0f50039b0df651b70efa28d928deb16182866dfe1027dc1a1135e4
--   batch 18            725b82c40268f129a8f7574cf4c75052d4778d9fd52f7bb2d677f6a1757ee9ae
--   batch 19            84845898324eae55cf2ffa47e3c881683a61656bd10add0bd835f152ca784819
--   batch 20            12bdd5efabf721a09df490488dc437bef3426e5cec35d2ec225ed2b30b10c72c
--   remaining listings  edbf59fe4255aace1e56f8d74f12c2de999475727b06106b469a55a0d5646b1f
-- Two fields of the value differ from them: source and decided_at carry Sam's typed yes and its day.
-- 351 rows follow the code COBIx staged. 40 follow an answer to a question put to Sam with this file: 30 in place of the staged code and 10 that no package held.
-- By question, the filed code and the staged one:
--   1: barstow_community NUAS HTEC, columbia NURSE HTEC, copper_mountain NA HTEC for NRSR, cuesta NAST HTEC, los_angeles_city NRS HCA HTEC,
--      los_angeles_harbor NRS HCA HTEC, los_angeles_mission NRS HCA HTEC, los_angeles_southwest NRS HCA HTEC, riverside_city NNA HTEC,
--      santa_barbara_city CNA HTEC, santa_rosa_junior NRA HTEC for NRSR, sierra NRSA HTEC for NRSR, southwestern CNA HTEC. Ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01:
--      "put all nurse aide courses under health care ancillaries".
--   3: ohlone LSP LSKL for LIBR.
--   4: long_beach_city HS COUN for HLMS.
--   5: columbia SKLDV DSPS for LSKL, crafton_hills EA DSPS for LSKL, santa_rosa_junior DRD DSPS for COUN.
--   6: mt_san_jacinto HEP no subject for IDST.
--   7: bakersfield ACDV LSKL for COUN.
--   8: santiago_canyon TELV FTVE for FMED.
--   9: butte LM FCSH for COUN.
--   11: orange_coast NS ENGR for ASTR.
--   12: los_angeles_city CO TECH ELET for ELCT, los_angeles_southwest CO TECH ELET for ITIS.
--   14: santa_barbara_city TIS CINT for FLNG.
--   15: orange_coast CFT PLST for MANU.
--   16: merritt ENVST ENVS for ECOL.
--   17: santa_rosa_junior CSKL COUN for IDST.
--   18: diablo_valley BUSEN BUSI for ENTR, glendale_community ENRTE BUSI for ENTR, moreno_valley ENP BUSI for ENTR, norco ENP BUSI for ENTR,
--      riverside_city ENP BUSI for ENTR, santa_rosa_junior ESHP BUSI for ENTR.
--   19: cerro_coso_community INDE MATH for ENGR.
--   20: irvine_valley SRM ENVS for ENVR.
--   21: chabot ESYS ELET for ELCT.
--   22: coastline_community BC BSOT for HEIT.
--   23: miracosta MAP HTEC for HEIT.
-- 3 rows replace the filing of December 16, 2026 by letters (kb/reference/subjects_d1_peer_votes_2026-12-16.csv), on the same yes:
--   mt_san_jacinto IPP SLNG for SLNA (line 33), skyline ESTM HVAC for CNST (line 19), citrus STEM IDST for WEXP (line 50).
-- No package of #3358 held the 10 nurse aide codes. Their credit listings alone are filed, and each course keeps its own common course:
--   barstow_community NUAS keeps its noncredit decision, VOCE, of 2026-12-01
--   riverside_city NNA 79, Medical Terminology for Healthcare Professionals, stays on HEIT M1039, Health Information Technology
--   los_angeles_harbor NRS HCA 399B, HOME HEALTH AIDE TRAINING PROGRAM, stays on HLTH M1023, Health
--   los_angeles_mission NRS HCA 399B, Home Health Aide Training Program, stays on HLTH M1023, Health
-- On the Subjects page 272 codes show this common subject already and 100 show another one and 19 show none:
--   contra_costa LARAZ HIST to ETHN, sacramento_city SURVY ENGT to ENSP, miracosta MAP HLTH to HTEC, lake_tahoe_community MOA HTEC to HEIT,
--   chabot ESYS ELCT to ELET, bakersfield MEDS RSPT to HTEC, los_medanos MANGT BUSI to MGMT, oxnard MST INDT to BIOL, merced DRON ITIS to UASY,
--   orange_coast MARA INDT to TRNS, palomar CMPST MACH to PLST, santa_rosa_junior ESHP ENTR to BUSI, foothill AHS ARTS to HLTH, yuba MCOMM FTVE to BRDC,
--   coastline_community BC HTEC to BSOT, skyline ESTM ENVS to HVAC, laney M/SVN BUSI to MGMT, chaffey CISGAME ITIS to COMP, chaffey IETMECH ROBO to ELMT,
--   palomar ZEVTEC AUTO to DIES, fullerton WELL HLTH to HTEC, lake_tahoe_community COM COMM to BRDC, rio_hondo TCED WELD to OSHA, reedley NAT NRSR to HTEC,
--   mt_san_jacinto HEP HUMA to no subject, cuesta PDS BUSI to MGMT, santa_rosa_junior HLC HTEC to HLTH, santa_monica PV ENVS to HVAC,
--   los_angeles_trade_technical OPMAINT CNSM to IMNT, coalinga AET ENVS to AGEN, diablo_valley BUSEN ENTR to BUSI, irvine_valley SRM ENVR to ENVS,
--   allan_hancock MB HTEC to HEIT, norco SCA SCLT to MANU, shasta AGSA AGRI to AGPR, college_of_the_canyons BEERST AGPR to HOSP, oxnard BRS ANTH to ETHN,
--   city_of_san_francisco BSEN BSOT to BUSI, los_angeles_pierce BSICSKL BSKL to COUN, city_of_san_francisco BSMA BSOT to MATH,
--   modesto_junior COLSK LSKL to COUN, cuesta DIST LIBT to COUN, cerro_coso_community INDE ENGR to MATH, college_of_the_desert LIS BSKL to LIBR,
--   foothill ALTW VOCE to DSPS, grossmont FACS CDEV to FCSH, rio_hondo OENG DIES to CNST, santa_rosa_junior DRD ELEC to DSPS, madera MM MANU to IMNT,
--   citrus STEM WEXP to IDST, santa_rosa_junior CSKL LSKL to COUN, evergreen_valley DLIT EDTC to ITIS, mt_san_antonio ACCS IDST to DSPS,
--   grossmont PDSS IDST to DSPS, los_angeles_city CO TECH ITIS to ELET, moreno_valley IAT ELMT to MANU, allan_hancock SPECI IDST to DSPS,
--   orange_coast HTEL CULN to HOSP, ohlone LSP LIBR to LSKL, crafton_hills EA LSKL to DSPS, orange_coast CFT WWKF to PLST, mission INS EDUC to LSKL,
--   folsom_lake CISA LIBR to ITIS, west_valley ELED CDEV to EDUC, yuba LEARN BSKL to LSKL, folsom_lake LTAT BSKL to LSKL, santiago_canyon TELV JOUR to FTVE,
--   los_angeles_valley ASIAN HIST to ASAM, los_angeles_southwest CO TECH ITIS to ELET, glendale_community ENRTE ENTR to BUSI,
--   los_angeles_valley ENVSTDS ENVS to BIOL, allan_hancock HLCR NRSR to HLTH, evergreen_valley II IDST to LSKL, butte LM COUN to FCSH,
--   copper_mountain NA NRSR to HTEC, santa_rosa_junior NRA NRSR to HTEC, sierra NRSA NRSR to HTEC, columbia SKLDV LSKL to DSPS,
--   san_diego_city SOLR MACH to HVAC, reedley WGSS ETHS to WMST, ventura DM MULT to DIES, college_of_the_desert AIS ETHA to BSOT, laney E/ET ELCT to ELEC,
--   santa_barbara_city COMP COMP to BSOT, riverside_city ENP ENTR to BUSI, moreno_valley ENP ENTR to BUSI, norco ENP ENTR to BUSI,
--   victor_valley CART CULN to ARTD, american_river CALJA EMST to FIRE, long_beach_city CART CULN to ARTS, barstow_community NUAS NRSR to HTEC,
--   cuesta NAST NRSR to HTEC, riverside_city NNA NRSR to HTEC, santa_barbara_city CNA NRSR to HTEC, southwestern CNA NRSR to HTEC,
--   los_angeles_city NRS HCA NRSR to HTEC, los_angeles_harbor NRS HCA NRSR to HTEC, los_angeles_mission NRS HCA NRSR to HTEC,
--   los_angeles_southwest NRS HCA NRSR to HTEC, columbia NURSE NRSR to HTEC, antelope_valley CA none to ITIS, coastline_community FN none to FDNT,
--   grossmont OT none to HTEC, glendale_community AT none to AVIA, rio_hondo HOSP none to HOSP, grossmont FS none to FCSH, cuesta HOSP none to HOSP,
--   bakersfield HOSP none to HOSP, clovis_community FN none to FDNT, clovis_community HOSP none to HOSP, copper_mountain HOSP none to HOSP,
--   clovis_community OT none to BSOT, american_river GLST none to SOCS, orange_coast NS none to ENGR, de_anza LS none to COUN, santa_monica OT none to OCTA,
--   reedley FAME none to MANU, college_of_the_sequoias ET none to ELEC, long_beach_city HS none to COUN.
-- 288 of the older codes are COBI's own picks of November 28, 2026 (kb/subject_title_hunt/20261128_common_picks_tail.csv for 238, 
-- _slate2.csv for 48 and _slate1.csv for 2); 76 read from the subject map (kb/reference/subject_discipline_map.json), which reads a code by its letters.
-- 8 read from a reviewer's statewide filing of 2026-11-24: riverside_city NNA, santa_barbara_city CNA, southwestern CNA, los_angeles_city NRS HCA, los_angeles_harbor NRS HCA, los_angeles_mission NRS HCA, los_angeles_southwest NRS HCA, columbia NURSE.
-- A saved decision is read first (kb/subject_decisions.py, resolve), so the insert alone wins over the pick, the statewide filing and the subject map. was keeps the older code.
-- Each row names one college's listing: the same letters at another college keep what they have.
-- The 454 noncredit courses under these codes keep what they have. No course card changes here.
-- Counted on main b80dbf141a: 2399 credit courses, 1098 of them on active programs, no count moved since the rows were staged. No earlier file on main
-- holds any of the 391 keys; the live read of the keys is in the receipt (live_read_before).
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for each batch, one for the
-- remaining listings and one for the nurse aide codes.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest_receipt.json
-- ROLLBACK: kb/migrations/2027-01-02_s881_subject_codes_job8_b5_rest_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:college_of_the_sequoias|SMED|credit', 'subject_decision', '{"common_code":"ATTR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Sports Medicine","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ATTR","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:laney|WDTEC|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Wood Technology","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:contra_costa|LARAZ|credit', 'subject_decision', '{"common_code":"ETHN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"La Raza Studies","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HIST","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:butte|AGS|credit', 'subject_decision', '{"common_code":"AGRI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Agriculture Science","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:los_angeles_city|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:mt_san_jacinto|IPP|credit', 'subject_decision', '{"common_code":"SLNG","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Interpreter Preparation","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"SLNG","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:merritt|MEDAS|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Assisting","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:sacramento_city|SURVY|credit', 'subject_decision', '{"common_code":"ENSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Surveying","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:rio_hondo|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Game Design","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:mt_san_antonio|HT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Histotechnology","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:chabot|GEOS|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Geological Sciences","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:ohlone|BSM|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Supervision and Management","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MGMT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:miracosta|MAP|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Administrative Professional","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:city_of_san_francisco|HCT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Care Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|PRPLTEK|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Process Plant Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:mt_san_jacinto|AUD|credit', 'subject_decision', '{"common_code":"MUSC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Audio Production","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MUSC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:american_river|ELTRN|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electrician Trainee","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:lake_tahoe_community|MOA|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Office Assistant","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:chabot|ESYS|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electronic Systems Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:city_of_san_francisco|PHST|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Philippine Studies","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:long_beach_city|BARB|credit', 'subject_decision', '{"common_code":"BARB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Barbering","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BARB","common_source":"subject_map"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:evergreen_valley|EDIT|credit', 'subject_decision', '{"common_code":"EDTC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Instructional Technology","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDTC","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:lemoore|ELET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electrical","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELET","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:lemoore|MM|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Maintenance Mechanics","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:bakersfield|MEDS|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Science","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RSPT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:san_diego_miramar|MLTT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Laboratory Technician Training","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:merced|AOM|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Administrative Office Management","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:los_medanos|MANGT|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Management and Supervision","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:oxnard|MST|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Marine Studies","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"INDT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:yuba|SPECH|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:merced|DRON|credit', 'subject_decision', '{"common_code":"UASY","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Drone Technology","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:west_los_angeles|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Game Art and Design","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:butte|HIM|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Information Management","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HEIT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:cerro_coso_community|SORL|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Sustainable Outdoor Recreation Leadership","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:orange_coast|MARA|credit', 'subject_decision', '{"common_code":"TRNS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Marine Activities","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"INDT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:folsom_lake|MEDTEC|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Technology","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:merritt|HLTOC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Professions and Occupations","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:orange_coast|INHL|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Integrative Health","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:cerritos|NPD|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"New Product Development","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MANU","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:sacramento_city|RAILR|credit', 'subject_decision', '{"common_code":"TRNS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Railroad Operations","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"TRNS","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:allan_hancock|REC|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Recreation","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:palomar|CMPST|credit', 'subject_decision', '{"common_code":"PLST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Composites","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MACH","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:coalinga|COM|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:mt_san_jacinto|ED|credit', 'subject_decision', '{"common_code":"EDUC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Education/Teacher Preparation","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDUC","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:santa_rosa_junior|ESHP|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Entrepreneurship","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:college_of_the_desert|G|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Geology","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:east_los_angeles|ENG TEK|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technician","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:mendocino|WOD|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Woodworking","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:foothill|AHS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Allied Health Sciences","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARTS","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:yuba|MCOMM|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Mass Communications","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:coastline_community|BC|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Computing","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:pasadena_city|HLSC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Science","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|SWM|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solid Waste Management","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:skyline|ESTM|credit', 'subject_decision', '{"common_code":"HVAC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solar Photovoltaics (Pv) Systems and Markets","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:college_of_the_redwoods|AQUA|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Aquaculture","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:laney|M/SVN|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Management & Supervision","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:chaffey|CISGAME|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Information Systems: Game Development","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:lemoore|COM|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:chaffey|IETMECH|credit', 'subject_decision', '{"common_code":"ELMT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Industrial Electrical Technology: Mechatronics","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ROBO","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:solano_community|OCED|credit', 'subject_decision', '{"common_code":"WEXP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Occupational Education","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WEXP","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|ORTH|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Orthopedic Technology","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:palomar|ZEVTEC|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Zero Emissions Vehicle Technology","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AUTO","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:fullerton|WELL|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Wellness","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|RDIO|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Radio","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BRDC","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:lake_tahoe_community|COM|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Communications","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:lake_tahoe_community|PEH|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Physical Education-Health","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|TCED|credit', 'subject_decision', '{"common_code":"OSHA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Technical Education","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WELD","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:coalinga|IMT|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Industrial Mechanics Tech","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:santa_ana|INFO|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Information Studies","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:reedley|NAT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Assistant Training","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:modesto_junior|CHEMT|credit', 'subject_decision', '{"common_code":"CHEM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Analytical Chemistry Technician","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CHEM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:san_diego_city|CRES|credit', 'subject_decision', '{"common_code":"PCST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Conflict Resolution","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PCST","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:mt_san_jacinto|HEP|credit', 'subject_decision', '{"decided_at":"2027-01-01","decided_by":"Sam","not_a_subject":true,"source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HUMA","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:san_bernardino_valley|PSYTCH|credit', 'subject_decision', '{"common_code":"NURP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Psychiatric Technology","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NURP","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:college_of_the_desert|RED|credit', 'subject_decision', '{"common_code":"REAL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Real Estate Development","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"REAL","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:clovis_community|REHT|credit', 'subject_decision', '{"common_code":"RHAB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Rehabilitation Aide","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RHAB","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:palo_verde|SPE|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:woodland_community|SPECH|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:citrus|SPWG|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Stationary Power Generation","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DIES","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:merced|VIRT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Virtual Office","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:cuesta|PDS|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Professional Development Studies","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:el_camino|GPM|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Games and Playable Media","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:skyline|BARB|credit', 'subject_decision', '{"common_code":"BARB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Barbering","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BARB","common_source":"subject_map"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ST MAIN|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Street Maintenance","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CNST","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:southwestern|ES/S|credit', 'subject_decision', '{"common_code":"PEDS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Exercise Science/Specialized","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PEDS","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:santa_rosa_junior|HLC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Care","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:santa_monica|PV|credit', 'subject_decision', '{"common_code":"HVAC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Photovoltaic Systems","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:college_of_alameda|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Information Studies","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|OPMAINT|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineer-Operator/Maintenance","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CNSM","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:bakersfield|WOOD|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Woodworking","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:coalinga|AET|credit', 'subject_decision', '{"common_code":"AGEN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Agriculture Engineering Tech","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:shasta|AGVIT|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Ag – Viticulture","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:diablo_valley|BUSEN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Entrepreneurship","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:college_of_the_redwoods|CET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computers & Electronics Tech","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELET","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:college_of_the_sequoias|CINA|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Cinema Arts","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:lemoore|DIME|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"User Experience Design","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:rio_hondo|DSCI|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Data Science","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:copper_mountain|G|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Geology","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:east_los_angeles|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:long_beach_city|LEARN|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Learning and Academic Resources","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:riverside_city|MIL|credit', 'subject_decision', '{"common_code":"MILS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Military Science","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MILS","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:antelope_valley|REC|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Recreational Leadership","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:modesto_junior|ELIC|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English Language Instruction for College","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:irvine_valley|SRM|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Sustainable Resource Management","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ELECL|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Power Line Mech Trne","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELEC","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:santiago_canyon|INFO|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Information Studies","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:norco|ALR|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading (Academic Literacy and Reading)","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:allan_hancock|MB|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Medical Billing","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:norco|SCA|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Supply Chain Automation","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"SCLT","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:copper_mountain|SP|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:merced|ALLH|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Allied Health","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:moreno_valley|ALR|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Academic Literacy and Reading","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:monterey_peninsula|ARTV|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Art - Video","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:college_of_the_canyons|CCE|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Civic Engagement and Community-Based Learning","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:modesto_junior|ENSCI|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Sciences","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:coastline_community|MCOM|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Radio, TV, Film","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:oxnard|PG|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Personal Growth","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:mt_san_antonio|AGAG|credit', 'subject_decision', '{"common_code":"AGRI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Agriculture: General Subjects","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:shasta|AGSA|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Ag – Sustainable Agriculture","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:moorpark|ANPH|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Anatomy and Physiology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:ventura|ANPH|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Anatomy/Physiology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:mt_san_antonio|APIS|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Asian American and Pacific Islander Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:barstow_community|BCTT|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Building Construction Trade Technology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CNST","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:college_of_the_canyons|BEERST|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Beer Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:oxnard|BRS|credit', 'subject_decision', '{"common_code":"ETHN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Border Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ANTH","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:city_of_san_francisco|BSEN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business English","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:los_angeles_pierce|BSICSKL|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Basic Skills","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:city_of_san_francisco|BSMA|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Mathematics","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:copper_mountain|BUAA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business – Administrative","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:chaffey|CISHDSP|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Information Systems Hardware","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:mt_san_antonio|CISM|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Information Systems: Management","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:san_joaquin_delta|CIVIL|credit', 'subject_decision', '{"common_code":"HUMA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Civilization","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HUMA","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:city_of_san_francisco|CLAS|credit', 'subject_decision', '{"common_code":"CLAS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Classics","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CLAS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:modesto_junior|COLSK|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College Skills","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:cuesta|DIST|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Distance","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBT","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:santa_rosa_junior|ENST|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Technology","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:los_angeles_harbor|ENV|credit', 'subject_decision', '{"common_code":"ARCH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Design","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARCH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ENV|credit', 'subject_decision', '{"common_code":"ARCH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Design","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARCH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:modesto_junior|FAMLF|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Family Life","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FCSH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:san_jose_city|HEALTH SCIENCE (HSCI)|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Science","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:san_jose_city|HEALTH SCIENCES (HSCI)|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:santa_rosa_junior|HLE|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Education","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:modesto_junior|HUMSR|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Social Work and Human Services","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:cerro_coso_community|INDE|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Industrial Engineering","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:city_of_san_francisco|LI S|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Information Skills","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:santa_rosa_junior|LIR|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library & Information Resource","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:college_of_the_desert|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library & Information Studies","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:fullerton|METL|credit', 'subject_decision', '{"common_code":"METL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Metallurgy","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"METL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:irvine_valley|MS|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Marine Science","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:glendale_community|MTLGY|credit', 'subject_decision', '{"common_code":"METL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Metallurgy","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"METL","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|OFF MCH|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Machines","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:porterville|OFFT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:long_beach_city|OSHA|credit', 'subject_decision', '{"common_code":"OSHA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Occupational Safety Health Administration","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"OSHA","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:mt_san_jacinto|OTEC|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:college_of_the_siskiyous|PEFI|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Physical Education Fitness","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:sierra|RISE|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Rise","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:west_valley|SJST|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Social Justice Studies","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:san_bernardino_valley|TECALC|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Technical Calculations","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:bakersfield|TECM|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Technical Mathematics","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:merritt|ENVST|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Management & Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|WFTL|credit', 'subject_decision', '{"common_code":"FIRE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Wildland Fire Logistics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FIRE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:foothill|ALTW|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Adaptive Learning: Transition to Work","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"VOCE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:fresno_city|DEVSER|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Developmental Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|FACS|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"The Nanny Profession","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CDEV","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_monica|IXD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Interaction Design","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cerro_coso_community|MIDW|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Midwifery","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:rio_hondo|OENG|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Operating Engineers","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DIES","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_city|BCAS|credit', 'subject_decision', '{"common_code":"CARP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Black Contractor''s Association Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CARP","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:madera|DEVSER|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Developmental Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_rosa_junior|DRD|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Resources Departmnt","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:reedley|DEVSER|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Developmental Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_barbara_city|TIS|credit', 'subject_decision', '{"common_code":"CINT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Translation and Interpretation","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CINT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:bakersfield|ACDV|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Academic Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:madera|MM|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Maintenance Mechanic","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MANU","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:citrus|STEM|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Science, Technology, Engineering & Math","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WEXP","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_rosa_junior|CSKL|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College Skills","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:evergreen_valley|DLIT|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Digital Literacy","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDTC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lassen|PGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Power Generation Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|ACCS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Access","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|PDSS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Personal Dev-Success Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_city|CO TECH|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:skyline|EDAC|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Access","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|MERT|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Media and Entertainment Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_southwest|Q CNTRL|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Quality Control","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MANU","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:southwestern|REC|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Recreation and Leisure Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_jose_city|DISABLED STUDENTS PROGRAMS AND SERVICES (DSPS)|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:moreno_valley|IAT|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Industrial Automation","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELMT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|SPECI|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Special Instruction","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|BUSOT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Office Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:orange_coast|HTEL|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hotel Management","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CULN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:orange_coast|IMVR|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Immersive Media Virtual Reality","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|LBRY|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Skills","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:ohlone|LSP|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:crafton_hills|EA|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Assistance","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:sierra|SKDV|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Skill Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_mesa|ALLH|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Allied Health","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:orange_coast|CFT|credit', 'subject_decision', '{"common_code":"PLST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Composite and Fabrication Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"WWKF","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_city|DMPR|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Digital Media Production","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|HESC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mission|INS|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Instructional Support","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDUC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:de_anza|LART|credit', 'subject_decision', '{"common_code":"ENGL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Language Arts","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:contra_costa|LIBST|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:palo_verde|NSC|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Science Clinical","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:contra_costa|PUBSR|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Public Service Education","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:skyline|ADAP|credit', 'subject_decision', '{"common_code":"PEDS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Kinesiology – Adaptive Physical Education","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PEDS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:ohlone|AF|credit', 'subject_decision', '{"common_code":"MILS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Aerospace Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MILS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_miramar|AUDI|credit', 'subject_decision', '{"common_code":"MUSC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Audio Production & Engineering","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MUSC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lake_tahoe_community|CAO|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Applications","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:folsom_lake|CISA|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Information Sciences - Applications","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:east_los_angeles|COLLEGE|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mendocino|EGR|credit', 'subject_decision', '{"common_code":"ENGR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:west_valley|ELED|credit', 'subject_decision', '{"common_code":"EDUC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Elementary Education","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CDEV","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:saddleback|FA|credit', 'subject_decision', '{"common_code":"ARTS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Fine Arts","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARTS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:pasadena_city|FLNG|credit', 'subject_decision', '{"common_code":"FLNG","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foreign Language","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FLNG","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:yuba|LEARN|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Learning and Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:chabot|LIBS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:folsom_lake|LTAT|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Learning, Tutoring, and Academic Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|RDG|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santiago_canyon|TELV|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Television/Video Communications","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"JOUR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|ARTZ|credit', 'subject_decision', '{"common_code":"ARTS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Art: Special Studio Arts","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARTS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_valley|ASIAN|credit', 'subject_decision', '{"common_code":"ASAM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HIST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:evergreen_valley|ATHM|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Athletics Intercollegiate Men","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:barstow_community|BARB|credit', 'subject_decision', '{"common_code":"BARB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Barbering","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BARB","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:merritt|BLDGM|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Maintenance Systems","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|CARDEV|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Career Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:crafton_hills|CHC|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College Life","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lassen|CMS|credit', 'subject_decision', '{"common_code":"FMED","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electronic Field Production","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FMED","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_southwest|CO TECH|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:moorpark|COL|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College Strategies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_southwest|COLLEGE|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"College","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:sacramento_city|COMDE|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Community Leadership Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|COMPC|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Applications","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|CONTCH|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Construction Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CNST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:evergreen_valley|DESGN|credit', 'subject_decision', '{"common_code":"DRAF","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Design","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DRAF","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:evergreen_valley|DISP|credit', 'subject_decision', '{"common_code":"PUBS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Public Safety Dispatcher","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PUBS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lassen|DRA|credit', 'subject_decision', '{"common_code":"THTR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Acting","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"THTR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:foothill|EDAC|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Access","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|EDTC|credit', 'subject_decision', '{"common_code":"EDTC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Technologies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDTC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:taft|EDTC|credit', 'subject_decision', '{"common_code":"EDTC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Educational Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EDTC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:sacramento_city|ENGLB|credit', 'subject_decision', '{"common_code":"ENGL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English - Laboratory","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|ENRTE|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Entrepreneurship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|ENV|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Environmental Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:los_angeles_valley|ENVSTDS|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:solano_community|FLNG|credit', 'subject_decision', '{"common_code":"FLNG","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foreign Language","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"FLNG","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lassen|FOLK|credit', 'subject_decision', '{"common_code":"DANC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Folk","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DANC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:moorpark|GR|credit', 'subject_decision', '{"common_code":"ARTS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Graphics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ARTS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|HEALTH SCIENCES|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:copper_mountain|HHA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Home Health Aide","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|HISTH|credit', 'subject_decision', '{"common_code":"HIST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"History Honors","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HIST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|HLCR|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Health Careers","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cerro_coso_community|ICC|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Information Competency","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:evergreen_valley|II|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Individualized Instruction","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:sacramento_city|INDS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Science Technology Engineering and Math","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_rosa_junior|KAQUA|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Kinesiology Aquatics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_city|LBAS|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Liberal Arts and Sciences","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_jose_city|LIBRARY STUDIES (LIB)|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:berkeley_city|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Information Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:butte|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library and Information Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:merritt|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Library Information Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:butte|LM|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Life Management","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_bernardino_valley|LPPS|credit', 'subject_decision', '{"common_code":"LEGL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Law, Public Policy, and Society","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LEGL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|MESA|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Mathematics, Engineering & Science Achievement","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:copper_mountain|NA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nurse Assistant","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_rosa_junior|NRA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing- Aide","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:sierra|NRSA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Assistant","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|OA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Administration","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_jacinto|ORA|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Oracle","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|PAP|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Physician Assistant Preparation","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|PDEO|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Personal Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:pasadena_city|PHCA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Personal Health Care Assistant","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:chabot|PHEACJUD|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Physical Education","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|RESPIRATORY THERAPY|credit', 'subject_decision', '{"common_code":"RSPT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Respiratory Therapy","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"RSPT","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_monica|SCI|credit', 'subject_decision', '{"common_code":"PHSC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Science – General Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PHSC","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:columbia|SKLDV|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Skills Development","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_city|SOLR|credit', 'subject_decision', '{"common_code":"HVAC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Solar","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MACH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:crafton_hills|SOWO|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Social Work","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|SPCOM|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Speech Communication","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_monica|STUGOV|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Student Activities","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|T ED|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Technical Mathematics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:el_camino|TMAT|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Technical Mathematics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:madera|VESL|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Vocational English as a Second Language","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:coalinga|VNPT|credit', 'subject_decision', '{"common_code":"NURP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Vocational Nursing and Psych T","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NURP","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:rio_hondo|VOCB|credit', 'subject_decision', '{"common_code":"ENGL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Vocabulary","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:reedley|WGSS|credit', 'subject_decision', '{"common_code":"WMST","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Women''s Gender & Sexuality Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:antelope_valley|CA|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Applications","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:ventura|DM|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Diesel Mechanics","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"MULT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:coastline_community|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods & Nutrition","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|OT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Orthopedic Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:glendale_community|AT|credit', 'subject_decision', '{"common_code":"AVIA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Aviation & Transportation","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:rio_hondo|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:grossmont|FS|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Family Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cuesta|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:bakersfield|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:clovis_community|FN|credit', 'subject_decision', '{"common_code":"FDNT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Foods and Nutrition","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:clovis_community|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality Management","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:copper_mountain|HOSP|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Hospitality","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:clovis_community|OT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:american_river|GLST|credit', 'subject_decision', '{"common_code":"SOCS","decided_at":"2027-01-01","decided_by":"Sam","local_title":null,"source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:orange_coast|NS|credit', 'subject_decision', '{"common_code":"ENGR","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Natural Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|CHEMH|credit', 'subject_decision', '{"common_code":"CHEM","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Chemistry Honors","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CHEM","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:de_anza|LS|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Learning Strategies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_monica|OT|credit', 'subject_decision', '{"common_code":"OCTA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Occupational Therapy","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cypress|CTRP|credit', 'subject_decision', '{"common_code":"CTRP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Court Reporting","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CTRP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:american_river|PLUMB|credit', 'subject_decision', '{"common_code":"PLMB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Apprenticeship – Plumbing","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PLMB","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cerritos|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Design Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:taft|CTRP|credit', 'subject_decision', '{"common_code":"CTRP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Court Reporting","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CTRP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:diablo_valley|PLUMB|credit', 'subject_decision', '{"common_code":"PLMB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Plumbing","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"PLMB","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:west_valley|BUSN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business Administration","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:las_positas|BUSN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:palomar|AIS|credit', 'subject_decision', '{"common_code":"ETHA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"American Indian Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHA","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|CART|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Culinary Arts","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CULN","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:bakersfield|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_rosa_junior|EMLS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English for Multilingual Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cypress|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:long_beach_city|COSA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer & Office Studies, Application Software","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BSOT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:diablo_valley|EET|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electrical/Electronics Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:rio_hondo|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|AIS|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Applications & Information Systems","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHA","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:laney|E/ET|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electricity / Electronics Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:columbia|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Programming and Information Systems","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_barbara_city|COMP|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Applications and Office Management","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_sequoias|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cuesta|EET|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electronics & Electrical Tech","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:moorpark|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_marin|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:riverside_city|ENP|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Entrepreneurship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:moreno_valley|ENP|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Entrepreneurship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:norco|ENP|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Entrepreneurship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENTR","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:reedley|FAME|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Advanced Manufacturing","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_sequoias|ET|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electrician Training","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lemoore|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Programming Concepts and Methodologies - C#","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:taft|BUSN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Business","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"BUSI","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santiago_canyon|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:east_los_angeles|EET|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Electrical Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:bakersfield|EMLS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English for Multilingual Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:fullerton|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:long_beach_city|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cerritos|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|CART|credit', 'subject_decision', '{"common_code":"ARTD","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Commercial Art","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CULN","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:imperial_valley|AIS|credit', 'subject_decision', '{"common_code":"ETHA","decided_at":"2027-01-01","decided_by":"Sam","local_title":"American Indigenous Studies","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ETHA","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_ana|EMLS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English for Multilingual Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:palomar|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:imperial_valley|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:modesto_junior|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:irvine_valley|RD|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:miracosta|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:rio_hondo|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading and Study Skills","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:west_los_angeles|EET|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering, Electrical Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ELCT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:american_river|CALJA|credit', 'subject_decision', '{"common_code":"FIRE","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Cal-JACs Firefighter Apprenticeship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"EMST","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_alameda|APPR|credit', 'subject_decision', '{"common_code":"AUTB","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Apprenticeship","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"AUTB","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cabrillo|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:fresno_city|EMLS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English for Multi-Lingual Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|ENGT|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Engineering Technology","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ENGT","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:contra_costa|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Computer Science","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_desert|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_city|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Support Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:city_of_san_francisco|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Services & Programs for Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:butte|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disabled Students Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_bernardino_valley|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading and Literacy","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:allan_hancock|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:de_anza|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_mesa|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Support Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:oxnard|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_ana|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English - Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mt_san_antonio|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Support Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:santa_barbara_city|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Services and Programs","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cerritos|EMLS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English for Multilingual Students","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:crafton_hills|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading and Study Skills","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:lassen|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:long_beach_city|CART|credit', 'subject_decision', '{"common_code":"ARTS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Creative Arts","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CULN","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:skyline|COMP|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Obj-Oriented Prgrm DE","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"COMP","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:san_diego_miramar|DSPS|credit', 'subject_decision', '{"common_code":"DSPS","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Disability Support Programs and Services","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"DSPS","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:victor_valley|ELS|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"2027-01-01","decided_by":"Sam","local_title":"English Language Skills","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"ESOL","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:long_beach_city|HS|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Homeland Security Admin","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":null,"common_source":null}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:mission|INF|credit', 'subject_decision', '{"common_code":"CULN","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Food Service Sanitation","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"CULN","common_source":"cobi"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:college_of_the_redwoods|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:cypress|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot'),
  ('SUBJ:yuba|READ|credit', 'subject_decision', '{"common_code":"READ","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Reading","source":"Subjects lightning round job 8 (codes), remaining listings; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"READ","common_source":"subject_map"}}', 'subjects-lr-job8-rest-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:barstow_community|NUAS|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Assistant","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:cuesta|NAST|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Assistant","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:riverside_city|NNA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Assistant","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:santa_barbara_city|CNA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Certified Nursing Assistant","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:southwestern|CNA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Certified Nursing Assistant","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:los_angeles_city|NRS HCA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing Health Care Ancillaries","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:los_angeles_harbor|NRS HCA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing-Health Care Ancillaries","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:los_angeles_mission|NRS HCA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing-Health Care Ancillaries","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:los_angeles_southwest|NRS HCA|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing-Health Care Ancillaries","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot'),
  ('SUBJ:columbia|NURSE|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"2027-01-01","decided_by":"Sam","local_title":"Nursing","source":"Subjects lightning round job 8 (codes), nurse aide codes; ruling r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01: \"put all nurse aide courses under health care ancillaries\"; owner ruling: Sam, January 1, 2027, 8:14 PM PT, in session, to \"Should I file all 391 subject listings as recommended?\": \"Yes all\"","was":{"common_code":"NRSR","common_source":"statewide_filing"}}', 'subjects-lr-job8-aides-20270101@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job8-b5-20270101@bot', 'subjects-lr-job8-b6-20270101@bot', 'subjects-lr-job8-b7-20270101@bot', 'subjects-lr-job8-b8-20270101@bot', 'subjects-lr-job8-b9-20270101@bot', 'subjects-lr-job8-b10-20270101@bot', 'subjects-lr-job8-b11-20270101@bot', 'subjects-lr-job8-b12-20270101@bot', 'subjects-lr-job8-b13-20270101@bot', 'subjects-lr-job8-b14-20270101@bot', 'subjects-lr-job8-b15-20270101@bot', 'subjects-lr-job8-b16-20270101@bot', 'subjects-lr-job8-b17-20270101@bot', 'subjects-lr-job8-b18-20270101@bot', 'subjects-lr-job8-b19-20270101@bot', 'subjects-lr-job8-b20-20270101@bot', 'subjects-lr-job8-rest-20270101@bot', 'subjects-lr-job8-aides-20270101@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back (expect filed 391, not_filed 0, yes_not_filled_in 0; the receipt's done_when holds the count of each batch). A key with no row
-- reads missing, and a key a person saved first reads another save stands.
with asked(key, batch, code) as (values
  ('SUBJ:allan_hancock|COMPC|credit', 'rest', 'BSOT'),
  ('SUBJ:allan_hancock|EDTC|credit', 'rest', 'EDTC'),
  ('SUBJ:allan_hancock|HLCR|credit', 'rest', 'HLTH'),
  ('SUBJ:allan_hancock|LBRY|credit', 'rest', 'LIBR'),
  ('SUBJ:allan_hancock|MB|credit', 'b15', 'HEIT'),
  ('SUBJ:allan_hancock|READ|credit', 'rest', 'READ'),
  ('SUBJ:allan_hancock|REC|credit', 'b9', 'RECR'),
  ('SUBJ:allan_hancock|SPCOM|credit', 'rest', 'COMM'),
  ('SUBJ:allan_hancock|SPECI|credit', 'rest', 'DSPS'),
  ('SUBJ:allan_hancock|WFTL|credit', 'rest', 'FIRE'),
  ('SUBJ:american_river|CALJA|credit', 'rest', 'FIRE'),
  ('SUBJ:american_river|ELTRN|credit', 'b6', 'ELEC'),
  ('SUBJ:american_river|GLST|credit', 'rest', 'SOCS'),
  ('SUBJ:american_river|PLUMB|credit', 'rest', 'PLMB'),
  ('SUBJ:antelope_valley|CA|credit', 'rest', 'ITIS'),
  ('SUBJ:antelope_valley|REC|credit', 'b15', 'RECR'),
  ('SUBJ:bakersfield|ACDV|credit', 'rest', 'LSKL'),
  ('SUBJ:bakersfield|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:bakersfield|EMLS|credit', 'rest', 'ESOL'),
  ('SUBJ:bakersfield|HOSP|credit', 'rest', 'HOSP'),
  ('SUBJ:bakersfield|MEDS|credit', 'b7', 'HTEC'),
  ('SUBJ:bakersfield|TECM|credit', 'b20', 'MATH'),
  ('SUBJ:bakersfield|WOOD|credit', 'b14', 'WWKC'),
  ('SUBJ:barstow_community|BARB|credit', 'rest', 'BARB'),
  ('SUBJ:barstow_community|BCTT|credit', 'b17', 'CNST'),
  ('SUBJ:barstow_community|NUAS|credit', 'aides', 'HTEC'),
  ('SUBJ:berkeley_city|LIS|credit', 'rest', 'LIBR'),
  ('SUBJ:butte|AGS|credit', 'b5', 'AGRI'),
  ('SUBJ:butte|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:butte|HIM|credit', 'b8', 'HEIT'),
  ('SUBJ:butte|LIS|credit', 'rest', 'LIBR'),
  ('SUBJ:butte|LM|credit', 'rest', 'FCSH'),
  ('SUBJ:cabrillo|READ|credit', 'rest', 'READ'),
  ('SUBJ:cerritos|EMLS|credit', 'rest', 'ESOL'),
  ('SUBJ:cerritos|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:cerritos|NPD|credit', 'b8', 'MANU'),
  ('SUBJ:cerritos|READ|credit', 'rest', 'READ'),
  ('SUBJ:cerro_coso_community|ICC|credit', 'rest', 'LIBR'),
  ('SUBJ:cerro_coso_community|INDE|credit', 'b19', 'MATH'),
  ('SUBJ:cerro_coso_community|MIDW|credit', 'rest', 'HLTH'),
  ('SUBJ:cerro_coso_community|SORL|credit', 'b8', 'RECR'),
  ('SUBJ:chabot|ESYS|credit', 'b6', 'ELET'),
  ('SUBJ:chabot|GEOS|credit', 'b6', 'GEOL'),
  ('SUBJ:chabot|LIBS|credit', 'rest', 'LIBR'),
  ('SUBJ:chabot|PHEACJUD|credit', 'rest', 'KINE'),
  ('SUBJ:chaffey|CISGAME|credit', 'b10', 'COMP'),
  ('SUBJ:chaffey|CISHDSP|credit', 'b18', 'ITIS'),
  ('SUBJ:chaffey|IETMECH|credit', 'b10', 'ELMT'),
  ('SUBJ:citrus|SPWG|credit', 'b12', 'DIES'),
  ('SUBJ:citrus|STEM|credit', 'rest', 'IDST'),
  ('SUBJ:city_of_san_francisco|BSEN|credit', 'b17', 'BUSI'),
  ('SUBJ:city_of_san_francisco|BSMA|credit', 'b17', 'MATH'),
  ('SUBJ:city_of_san_francisco|CLAS|credit', 'b18', 'CLAS'),
  ('SUBJ:city_of_san_francisco|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:city_of_san_francisco|HCT|credit', 'b6', 'HTEC'),
  ('SUBJ:city_of_san_francisco|LI S|credit', 'b19', 'LIBR'),
  ('SUBJ:city_of_san_francisco|PHST|credit', 'b6', 'ETHS'),
  ('SUBJ:clovis_community|FN|credit', 'rest', 'FDNT'),
  ('SUBJ:clovis_community|HOSP|credit', 'rest', 'HOSP'),
  ('SUBJ:clovis_community|OT|credit', 'rest', 'BSOT'),
  ('SUBJ:clovis_community|REHT|credit', 'b12', 'RHAB'),
  ('SUBJ:coalinga|AET|credit', 'b14', 'AGEN'),
  ('SUBJ:coalinga|COM|credit', 'b9', 'COMM'),
  ('SUBJ:coalinga|IMT|credit', 'b11', 'IMNT'),
  ('SUBJ:coalinga|VNPT|credit', 'rest', 'NURP'),
  ('SUBJ:coastline_community|BC|credit', 'b10', 'BSOT'),
  ('SUBJ:coastline_community|FN|credit', 'rest', 'FDNT'),
  ('SUBJ:coastline_community|MCOM|credit', 'b16', 'FTVE'),
  ('SUBJ:college_of_alameda|APPR|credit', 'rest', 'AUTB'),
  ('SUBJ:college_of_alameda|LIS|credit', 'b13', 'LIBR'),
  ('SUBJ:college_of_marin|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:college_of_the_canyons|BEERST|credit', 'b17', 'HOSP'),
  ('SUBJ:college_of_the_canyons|CCE|credit', 'b16', 'IDST'),
  ('SUBJ:college_of_the_desert|AIS|credit', 'rest', 'BSOT'),
  ('SUBJ:college_of_the_desert|CART|credit', 'rest', 'CULN'),
  ('SUBJ:college_of_the_desert|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:college_of_the_desert|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:college_of_the_desert|G|credit', 'b9', 'GEOL'),
  ('SUBJ:college_of_the_desert|HEALTH SCIENCES|credit', 'rest', 'HLTH'),
  ('SUBJ:college_of_the_desert|LIS|credit', 'b19', 'LIBR'),
  ('SUBJ:college_of_the_desert|MESA|credit', 'rest', 'COUN'),
  ('SUBJ:college_of_the_desert|RDG|credit', 'rest', 'READ'),
  ('SUBJ:college_of_the_desert|RED|credit', 'b12', 'REAL'),
  ('SUBJ:college_of_the_redwoods|AQUA|credit', 'b10', 'AGPR'),
  ('SUBJ:college_of_the_redwoods|CET|credit', 'b14', 'ELET'),
  ('SUBJ:college_of_the_redwoods|READ|credit', 'rest', 'READ'),
  ('SUBJ:college_of_the_sequoias|CINA|credit', 'b14', 'FTVE'),
  ('SUBJ:college_of_the_sequoias|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:college_of_the_sequoias|ET|credit', 'rest', 'ELEC'),
  ('SUBJ:college_of_the_sequoias|SMED|credit', 'b5', 'ATTR'),
  ('SUBJ:college_of_the_siskiyous|PEFI|credit', 'b20', 'KINE'),
  ('SUBJ:columbia|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:columbia|NURSE|credit', 'aides', 'HTEC'),
  ('SUBJ:columbia|SKLDV|credit', 'rest', 'DSPS'),
  ('SUBJ:contra_costa|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:contra_costa|LARAZ|credit', 'b5', 'ETHN'),
  ('SUBJ:contra_costa|LIBST|credit', 'rest', 'LIBR'),
  ('SUBJ:contra_costa|PUBSR|credit', 'rest', 'KINE'),
  ('SUBJ:copper_mountain|BUAA|credit', 'b17', 'BSOT'),
  ('SUBJ:copper_mountain|G|credit', 'b14', 'GEOL'),
  ('SUBJ:copper_mountain|HHA|credit', 'rest', 'HTEC'),
  ('SUBJ:copper_mountain|HOSP|credit', 'rest', 'HOSP'),
  ('SUBJ:copper_mountain|NA|credit', 'rest', 'HTEC'),
  ('SUBJ:copper_mountain|SP|credit', 'b16', 'COMM'),
  ('SUBJ:crafton_hills|CHC|credit', 'rest', 'COUN'),
  ('SUBJ:crafton_hills|EA|credit', 'rest', 'DSPS'),
  ('SUBJ:crafton_hills|READ|credit', 'rest', 'READ'),
  ('SUBJ:crafton_hills|SOWO|credit', 'rest', 'COUN'),
  ('SUBJ:cuesta|DIST|credit', 'b18', 'COUN'),
  ('SUBJ:cuesta|EET|credit', 'rest', 'ELCT'),
  ('SUBJ:cuesta|HOSP|credit', 'rest', 'HOSP'),
  ('SUBJ:cuesta|NAST|credit', 'aides', 'HTEC'),
  ('SUBJ:cuesta|PDS|credit', 'b13', 'MGMT'),
  ('SUBJ:cypress|CTRP|credit', 'rest', 'CTRP'),
  ('SUBJ:cypress|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:cypress|READ|credit', 'rest', 'READ'),
  ('SUBJ:de_anza|LART|credit', 'rest', 'ENGL'),
  ('SUBJ:de_anza|LS|credit', 'rest', 'COUN'),
  ('SUBJ:de_anza|READ|credit', 'rest', 'READ'),
  ('SUBJ:diablo_valley|BUSEN|credit', 'b14', 'BUSI'),
  ('SUBJ:diablo_valley|EET|credit', 'rest', 'ELCT'),
  ('SUBJ:diablo_valley|PLUMB|credit', 'rest', 'PLMB'),
  ('SUBJ:east_los_angeles|COLLEGE|credit', 'rest', 'COUN'),
  ('SUBJ:east_los_angeles|EET|credit', 'rest', 'ELCT'),
  ('SUBJ:east_los_angeles|ENG TEK|credit', 'b9', 'ENGT'),
  ('SUBJ:east_los_angeles|GAD|credit', 'b14', 'MULT'),
  ('SUBJ:el_camino|GPM|credit', 'b13', 'MULT'),
  ('SUBJ:el_camino|TMAT|credit', 'rest', 'MATH'),
  ('SUBJ:evergreen_valley|ATHM|credit', 'rest', 'KINE'),
  ('SUBJ:evergreen_valley|DESGN|credit', 'rest', 'DRAF'),
  ('SUBJ:evergreen_valley|DISP|credit', 'rest', 'PUBS'),
  ('SUBJ:evergreen_valley|DLIT|credit', 'rest', 'ITIS'),
  ('SUBJ:evergreen_valley|EDIT|credit', 'b7', 'EDTC'),
  ('SUBJ:evergreen_valley|II|credit', 'rest', 'LSKL'),
  ('SUBJ:folsom_lake|CISA|credit', 'rest', 'ITIS'),
  ('SUBJ:folsom_lake|LTAT|credit', 'rest', 'LSKL'),
  ('SUBJ:folsom_lake|MEDTEC|credit', 'b8', 'HTEC'),
  ('SUBJ:foothill|AHS|credit', 'b9', 'HLTH'),
  ('SUBJ:foothill|ALTW|credit', 'rest', 'DSPS'),
  ('SUBJ:foothill|EDAC|credit', 'rest', 'DSPS'),
  ('SUBJ:fresno_city|DEVSER|credit', 'rest', 'DSPS'),
  ('SUBJ:fresno_city|EMLS|credit', 'rest', 'ESOL'),
  ('SUBJ:fullerton|METL|credit', 'b19', 'METL'),
  ('SUBJ:fullerton|READ|credit', 'rest', 'READ'),
  ('SUBJ:fullerton|WELL|credit', 'b11', 'HTEC'),
  ('SUBJ:glendale_community|AT|credit', 'rest', 'AVIA'),
  ('SUBJ:glendale_community|BUSOT|credit', 'rest', 'BSOT'),
  ('SUBJ:glendale_community|ENRTE|credit', 'rest', 'BUSI'),
  ('SUBJ:glendale_community|ENV|credit', 'rest', 'ENVS'),
  ('SUBJ:glendale_community|MTLGY|credit', 'b20', 'METL'),
  ('SUBJ:glendale_community|OA|credit', 'rest', 'BSOT'),
  ('SUBJ:glendale_community|T ED|credit', 'rest', 'MATH'),
  ('SUBJ:grossmont|FACS|credit', 'rest', 'FCSH'),
  ('SUBJ:grossmont|FS|credit', 'rest', 'FCSH'),
  ('SUBJ:grossmont|HESC|credit', 'rest', 'HLTH'),
  ('SUBJ:grossmont|OT|credit', 'rest', 'HTEC'),
  ('SUBJ:grossmont|PDEO|credit', 'rest', 'COUN'),
  ('SUBJ:grossmont|PDSS|credit', 'rest', 'DSPS'),
  ('SUBJ:imperial_valley|AIS|credit', 'rest', 'ETHA'),
  ('SUBJ:imperial_valley|READ|credit', 'rest', 'READ'),
  ('SUBJ:irvine_valley|MS|credit', 'b19', 'GEOL'),
  ('SUBJ:irvine_valley|RD|credit', 'rest', 'READ'),
  ('SUBJ:irvine_valley|SRM|credit', 'b15', 'ENVS'),
  ('SUBJ:lake_tahoe_community|CAO|credit', 'rest', 'BSOT'),
  ('SUBJ:lake_tahoe_community|COM|credit', 'b11', 'BRDC'),
  ('SUBJ:lake_tahoe_community|MOA|credit', 'b6', 'HEIT'),
  ('SUBJ:lake_tahoe_community|PEH|credit', 'b11', 'HLTH'),
  ('SUBJ:laney|E/ET|credit', 'rest', 'ELEC'),
  ('SUBJ:laney|M/SVN|credit', 'b10', 'MGMT'),
  ('SUBJ:laney|WDTEC|credit', 'b5', 'WWKC'),
  ('SUBJ:las_positas|BUSN|credit', 'rest', 'BUSI'),
  ('SUBJ:lassen|CMS|credit', 'rest', 'FMED'),
  ('SUBJ:lassen|DRA|credit', 'rest', 'THTR'),
  ('SUBJ:lassen|FOLK|credit', 'rest', 'DANC'),
  ('SUBJ:lassen|PGT|credit', 'rest', 'ENGT'),
  ('SUBJ:lassen|READ|credit', 'rest', 'READ'),
  ('SUBJ:lemoore|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:lemoore|COM|credit', 'b10', 'COMM'),
  ('SUBJ:lemoore|DIME|credit', 'b14', 'MULT'),
  ('SUBJ:lemoore|ELET|credit', 'b7', 'ELET'),
  ('SUBJ:lemoore|MM|credit', 'b7', 'IMNT'),
  ('SUBJ:long_beach_city|BARB|credit', 'b7', 'BARB'),
  ('SUBJ:long_beach_city|CART|credit', 'rest', 'ARTS'),
  ('SUBJ:long_beach_city|COSA|credit', 'rest', 'BSOT'),
  ('SUBJ:long_beach_city|HS|credit', 'rest', 'COUN'),
  ('SUBJ:long_beach_city|LEARN|credit', 'b15', 'LSKL'),
  ('SUBJ:long_beach_city|OSHA|credit', 'b20', 'OSHA'),
  ('SUBJ:long_beach_city|READ|credit', 'rest', 'READ'),
  ('SUBJ:los_angeles_city|CO TECH|credit', 'rest', 'ELET'),
  ('SUBJ:los_angeles_city|GAD|credit', 'b5', 'MULT'),
  ('SUBJ:los_angeles_city|NRS HCA|credit', 'aides', 'HTEC'),
  ('SUBJ:los_angeles_harbor|ENV|credit', 'b18', 'ARCH'),
  ('SUBJ:los_angeles_harbor|NRS HCA|credit', 'aides', 'HTEC'),
  ('SUBJ:los_angeles_mission|NRS HCA|credit', 'aides', 'HTEC'),
  ('SUBJ:los_angeles_pierce|BSICSKL|credit', 'b17', 'COUN'),
  ('SUBJ:los_angeles_southwest|CO TECH|credit', 'rest', 'ELET'),
  ('SUBJ:los_angeles_southwest|COLLEGE|credit', 'rest', 'COUN'),
  ('SUBJ:los_angeles_southwest|NRS HCA|credit', 'aides', 'HTEC'),
  ('SUBJ:los_angeles_southwest|Q CNTRL|credit', 'rest', 'MANU'),
  ('SUBJ:los_angeles_trade_technical|ELECL|credit', 'b15', 'ELEC'),
  ('SUBJ:los_angeles_trade_technical|ENV|credit', 'b18', 'ARCH'),
  ('SUBJ:los_angeles_trade_technical|GAD|credit', 'b9', 'MULT'),
  ('SUBJ:los_angeles_trade_technical|OFF MCH|credit', 'b20', 'BSOT'),
  ('SUBJ:los_angeles_trade_technical|OPMAINT|credit', 'b13', 'IMNT'),
  ('SUBJ:los_angeles_trade_technical|PRPLTEK|credit', 'b6', 'IMNT'),
  ('SUBJ:los_angeles_trade_technical|ST MAIN|credit', 'b13', 'CNST'),
  ('SUBJ:los_angeles_trade_technical|SWM|credit', 'b10', 'ENVS'),
  ('SUBJ:los_angeles_valley|ASIAN|credit', 'rest', 'ASAM'),
  ('SUBJ:los_angeles_valley|ENVSTDS|credit', 'rest', 'BIOL'),
  ('SUBJ:los_medanos|MANGT|credit', 'b7', 'MGMT'),
  ('SUBJ:madera|DEVSER|credit', 'rest', 'DSPS'),
  ('SUBJ:madera|MM|credit', 'rest', 'IMNT'),
  ('SUBJ:madera|VESL|credit', 'rest', 'ESOL'),
  ('SUBJ:mendocino|EGR|credit', 'rest', 'ENGR'),
  ('SUBJ:mendocino|WOD|credit', 'b9', 'WWKC'),
  ('SUBJ:merced|ALLH|credit', 'b16', 'HTEC'),
  ('SUBJ:merced|AOM|credit', 'b7', 'BSOT'),
  ('SUBJ:merced|DRON|credit', 'b8', 'UASY'),
  ('SUBJ:merced|VIRT|credit', 'b13', 'BSOT'),
  ('SUBJ:merritt|BLDGM|credit', 'rest', 'IMNT'),
  ('SUBJ:merritt|ENVST|credit', 'rest', 'ENVS'),
  ('SUBJ:merritt|HLTOC|credit', 'b8', 'HLTH'),
  ('SUBJ:merritt|LIS|credit', 'rest', 'LIBR'),
  ('SUBJ:merritt|MEDAS|credit', 'b5', 'HTEC'),
  ('SUBJ:miracosta|MAP|credit', 'b6', 'HTEC'),
  ('SUBJ:miracosta|READ|credit', 'rest', 'READ'),
  ('SUBJ:mission|INF|credit', 'rest', 'CULN'),
  ('SUBJ:mission|INS|credit', 'rest', 'LSKL'),
  ('SUBJ:modesto_junior|CHEMT|credit', 'b12', 'CHEM'),
  ('SUBJ:modesto_junior|COLSK|credit', 'b18', 'COUN'),
  ('SUBJ:modesto_junior|ELIC|credit', 'b15', 'ESOL'),
  ('SUBJ:modesto_junior|ENSCI|credit', 'b16', 'BIOL'),
  ('SUBJ:modesto_junior|FAMLF|credit', 'b18', 'FCSH'),
  ('SUBJ:modesto_junior|HUMSR|credit', 'b19', 'COUN'),
  ('SUBJ:modesto_junior|READ|credit', 'rest', 'READ'),
  ('SUBJ:monterey_peninsula|ARTV|credit', 'b16', 'FTVE'),
  ('SUBJ:moorpark|ANPH|credit', 'b17', 'BIOL'),
  ('SUBJ:moorpark|COL|credit', 'rest', 'COUN'),
  ('SUBJ:moorpark|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:moorpark|GR|credit', 'rest', 'ARTS'),
  ('SUBJ:moreno_valley|ALR|credit', 'b16', 'READ'),
  ('SUBJ:moreno_valley|ENP|credit', 'rest', 'BUSI'),
  ('SUBJ:moreno_valley|IAT|credit', 'rest', 'MANU'),
  ('SUBJ:mt_san_antonio|ACCS|credit', 'rest', 'DSPS'),
  ('SUBJ:mt_san_antonio|AGAG|credit', 'b16', 'AGRI'),
  ('SUBJ:mt_san_antonio|APIS|credit', 'b17', 'ETHS'),
  ('SUBJ:mt_san_antonio|ARTZ|credit', 'rest', 'ARTS'),
  ('SUBJ:mt_san_antonio|CISM|credit', 'b18', 'ITIS'),
  ('SUBJ:mt_san_antonio|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:mt_san_antonio|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:mt_san_antonio|HT|credit', 'b5', 'HTEC'),
  ('SUBJ:mt_san_antonio|PAP|credit', 'rest', 'HTEC'),
  ('SUBJ:mt_san_antonio|READ|credit', 'rest', 'READ'),
  ('SUBJ:mt_san_jacinto|AUD|credit', 'b6', 'MUSC'),
  ('SUBJ:mt_san_jacinto|ED|credit', 'b9', 'EDUC'),
  ('SUBJ:mt_san_jacinto|HEP|credit', 'b12', null),
  ('SUBJ:mt_san_jacinto|IPP|credit', 'b5', 'SLNG'),
  ('SUBJ:mt_san_jacinto|ORA|credit', 'rest', 'ITIS'),
  ('SUBJ:mt_san_jacinto|OTEC|credit', 'b20', 'BSOT'),
  ('SUBJ:norco|ALR|credit', 'b15', 'READ'),
  ('SUBJ:norco|ENP|credit', 'rest', 'BUSI'),
  ('SUBJ:norco|SCA|credit', 'b15', 'MANU'),
  ('SUBJ:ohlone|AF|credit', 'rest', 'MILS'),
  ('SUBJ:ohlone|BSM|credit', 'b6', 'MGMT'),
  ('SUBJ:ohlone|LSP|credit', 'rest', 'LSKL'),
  ('SUBJ:orange_coast|CFT|credit', 'rest', 'PLST'),
  ('SUBJ:orange_coast|HTEL|credit', 'rest', 'HOSP'),
  ('SUBJ:orange_coast|IMVR|credit', 'rest', 'MULT'),
  ('SUBJ:orange_coast|INHL|credit', 'b8', 'HLTH'),
  ('SUBJ:orange_coast|MARA|credit', 'b8', 'TRNS'),
  ('SUBJ:orange_coast|NS|credit', 'rest', 'ENGR'),
  ('SUBJ:oxnard|BRS|credit', 'b17', 'ETHN'),
  ('SUBJ:oxnard|MST|credit', 'b7', 'BIOL'),
  ('SUBJ:oxnard|PG|credit', 'b16', 'COUN'),
  ('SUBJ:oxnard|READ|credit', 'rest', 'READ'),
  ('SUBJ:palo_verde|NSC|credit', 'rest', 'HTEC'),
  ('SUBJ:palo_verde|SPE|credit', 'b12', 'COMM'),
  ('SUBJ:palomar|AIS|credit', 'rest', 'ETHA'),
  ('SUBJ:palomar|CMPST|credit', 'b9', 'PLST'),
  ('SUBJ:palomar|READ|credit', 'rest', 'READ'),
  ('SUBJ:palomar|ZEVTEC|credit', 'b11', 'DIES'),
  ('SUBJ:pasadena_city|FLNG|credit', 'rest', 'FLNG'),
  ('SUBJ:pasadena_city|HLSC|credit', 'b10', 'HLTH'),
  ('SUBJ:pasadena_city|PHCA|credit', 'rest', 'HTEC'),
  ('SUBJ:porterville|OFFT|credit', 'b20', 'BSOT'),
  ('SUBJ:reedley|DEVSER|credit', 'rest', 'DSPS'),
  ('SUBJ:reedley|FAME|credit', 'rest', 'MANU'),
  ('SUBJ:reedley|NAT|credit', 'b12', 'HTEC'),
  ('SUBJ:reedley|WGSS|credit', 'rest', 'WMST'),
  ('SUBJ:rio_hondo|DSCI|credit', 'b14', 'MATH'),
  ('SUBJ:rio_hondo|ENGT|credit', 'rest', 'ENGT'),
  ('SUBJ:rio_hondo|GAD|credit', 'b5', 'MULT'),
  ('SUBJ:rio_hondo|HOSP|credit', 'rest', 'HOSP'),
  ('SUBJ:rio_hondo|OENG|credit', 'rest', 'CNST'),
  ('SUBJ:rio_hondo|ORTH|credit', 'b11', 'HTEC'),
  ('SUBJ:rio_hondo|RDIO|credit', 'b11', 'BRDC'),
  ('SUBJ:rio_hondo|READ|credit', 'rest', 'READ'),
  ('SUBJ:rio_hondo|TCED|credit', 'b11', 'OSHA'),
  ('SUBJ:rio_hondo|VOCB|credit', 'rest', 'ENGL'),
  ('SUBJ:riverside_city|ENP|credit', 'rest', 'BUSI'),
  ('SUBJ:riverside_city|MIL|credit', 'b15', 'MILS'),
  ('SUBJ:riverside_city|NNA|credit', 'aides', 'HTEC'),
  ('SUBJ:sacramento_city|COMDE|credit', 'rest', 'COUN'),
  ('SUBJ:sacramento_city|ENGLB|credit', 'rest', 'ENGL'),
  ('SUBJ:sacramento_city|INDS|credit', 'rest', 'IDST'),
  ('SUBJ:sacramento_city|RAILR|credit', 'b8', 'TRNS'),
  ('SUBJ:sacramento_city|SURVY|credit', 'b5', 'ENSP'),
  ('SUBJ:saddleback|FA|credit', 'rest', 'ARTS'),
  ('SUBJ:san_bernardino_valley|LPPS|credit', 'rest', 'LEGL'),
  ('SUBJ:san_bernardino_valley|PSYTCH|credit', 'b12', 'NURP'),
  ('SUBJ:san_bernardino_valley|READ|credit', 'rest', 'READ'),
  ('SUBJ:san_bernardino_valley|TECALC|credit', 'b20', 'MATH'),
  ('SUBJ:san_diego_city|BCAS|credit', 'rest', 'CARP'),
  ('SUBJ:san_diego_city|CRES|credit', 'b12', 'PCST'),
  ('SUBJ:san_diego_city|DMPR|credit', 'rest', 'MULT'),
  ('SUBJ:san_diego_city|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:san_diego_city|LBAS|credit', 'rest', 'IDST'),
  ('SUBJ:san_diego_city|SOLR|credit', 'rest', 'HVAC'),
  ('SUBJ:san_diego_mesa|ALLH|credit', 'rest', 'HTEC'),
  ('SUBJ:san_diego_mesa|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:san_diego_miramar|AUDI|credit', 'rest', 'MUSC'),
  ('SUBJ:san_diego_miramar|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:san_diego_miramar|MLTT|credit', 'b7', 'HTEC'),
  ('SUBJ:san_joaquin_delta|CIVIL|credit', 'b18', 'HUMA'),
  ('SUBJ:san_jose_city|DISABLED STUDENTS PROGRAMS AND SERVICES (DSPS)|credit', 'rest', 'DSPS'),
  ('SUBJ:san_jose_city|HEALTH SCIENCE (HSCI)|credit', 'b19', 'HLTH'),
  ('SUBJ:san_jose_city|HEALTH SCIENCES (HSCI)|credit', 'b19', 'HLTH'),
  ('SUBJ:san_jose_city|LIBRARY STUDIES (LIB)|credit', 'rest', 'LIBR'),
  ('SUBJ:santa_ana|EMLS|credit', 'rest', 'ESOL'),
  ('SUBJ:santa_ana|INFO|credit', 'b11', 'LIBR'),
  ('SUBJ:santa_ana|READ|credit', 'rest', 'READ'),
  ('SUBJ:santa_barbara_city|CNA|credit', 'aides', 'HTEC'),
  ('SUBJ:santa_barbara_city|COMP|credit', 'rest', 'BSOT'),
  ('SUBJ:santa_barbara_city|DSPS|credit', 'rest', 'DSPS'),
  ('SUBJ:santa_barbara_city|TIS|credit', 'rest', 'CINT'),
  ('SUBJ:santa_monica|IXD|credit', 'rest', 'MULT'),
  ('SUBJ:santa_monica|OT|credit', 'rest', 'OCTA'),
  ('SUBJ:santa_monica|PV|credit', 'b13', 'HVAC'),
  ('SUBJ:santa_monica|SCI|credit', 'rest', 'PHSC'),
  ('SUBJ:santa_monica|STUGOV|credit', 'rest', 'COUN'),
  ('SUBJ:santa_rosa_junior|CSKL|credit', 'rest', 'COUN'),
  ('SUBJ:santa_rosa_junior|DRD|credit', 'rest', 'DSPS'),
  ('SUBJ:santa_rosa_junior|EMLS|credit', 'rest', 'ESOL'),
  ('SUBJ:santa_rosa_junior|ENST|credit', 'b18', 'ENVS'),
  ('SUBJ:santa_rosa_junior|ESHP|credit', 'b9', 'BUSI'),
  ('SUBJ:santa_rosa_junior|HLC|credit', 'b13', 'HLTH'),
  ('SUBJ:santa_rosa_junior|HLE|credit', 'b19', 'HLTH'),
  ('SUBJ:santa_rosa_junior|KAQUA|credit', 'rest', 'KINE'),
  ('SUBJ:santa_rosa_junior|LIR|credit', 'b19', 'LIBR'),
  ('SUBJ:santa_rosa_junior|NRA|credit', 'rest', 'HTEC'),
  ('SUBJ:santiago_canyon|INFO|credit', 'b15', 'LIBR'),
  ('SUBJ:santiago_canyon|READ|credit', 'rest', 'READ'),
  ('SUBJ:santiago_canyon|TELV|credit', 'rest', 'FTVE'),
  ('SUBJ:shasta|AGSA|credit', 'b16', 'AGPR'),
  ('SUBJ:shasta|AGVIT|credit', 'b14', 'AGPR'),
  ('SUBJ:sierra|NRSA|credit', 'rest', 'HTEC'),
  ('SUBJ:sierra|RISE|credit', 'b20', 'COUN'),
  ('SUBJ:sierra|SKDV|credit', 'rest', 'LSKL'),
  ('SUBJ:skyline|ADAP|credit', 'rest', 'PEDS'),
  ('SUBJ:skyline|BARB|credit', 'b13', 'BARB'),
  ('SUBJ:skyline|COMP|credit', 'rest', 'COMP'),
  ('SUBJ:skyline|EDAC|credit', 'rest', 'DSPS'),
  ('SUBJ:skyline|ESTM|credit', 'b10', 'HVAC'),
  ('SUBJ:solano_community|FLNG|credit', 'rest', 'FLNG'),
  ('SUBJ:solano_community|OCED|credit', 'b11', 'WEXP'),
  ('SUBJ:southwestern|CNA|credit', 'aides', 'HTEC'),
  ('SUBJ:southwestern|ES/S|credit', 'b13', 'PEDS'),
  ('SUBJ:southwestern|REC|credit', 'rest', 'RECR'),
  ('SUBJ:taft|BUSN|credit', 'rest', 'BUSI'),
  ('SUBJ:taft|CTRP|credit', 'rest', 'CTRP'),
  ('SUBJ:taft|EDTC|credit', 'rest', 'EDTC'),
  ('SUBJ:ventura|ANPH|credit', 'b17', 'BIOL'),
  ('SUBJ:ventura|DM|credit', 'rest', 'DIES'),
  ('SUBJ:victor_valley|CARDEV|credit', 'rest', 'COUN'),
  ('SUBJ:victor_valley|CART|credit', 'rest', 'ARTD'),
  ('SUBJ:victor_valley|CHEMH|credit', 'rest', 'CHEM'),
  ('SUBJ:victor_valley|CONTCH|credit', 'rest', 'CNST'),
  ('SUBJ:victor_valley|ELS|credit', 'rest', 'ESOL'),
  ('SUBJ:victor_valley|HISTH|credit', 'rest', 'HIST'),
  ('SUBJ:victor_valley|MERT|credit', 'rest', 'MULT'),
  ('SUBJ:victor_valley|RESPIRATORY THERAPY|credit', 'rest', 'RSPT'),
  ('SUBJ:west_los_angeles|EET|credit', 'rest', 'ELCT'),
  ('SUBJ:west_los_angeles|GAD|credit', 'b8', 'MULT'),
  ('SUBJ:west_valley|BUSN|credit', 'rest', 'BUSI'),
  ('SUBJ:west_valley|ELED|credit', 'rest', 'EDUC'),
  ('SUBJ:west_valley|SJST|credit', 'b20', 'ETHS'),
  ('SUBJ:woodland_community|SPECH|credit', 'b12', 'COMM'),
  ('SUBJ:yuba|LEARN|credit', 'rest', 'LSKL'),
  ('SUBJ:yuba|MCOMM|credit', 'b10', 'BRDC'),
  ('SUBJ:yuba|READ|credit', 'rest', 'READ'),
  ('SUBJ:yuba|SPECH|credit', 'b7', 'COMM')),
seen as (
  select a.key, a.batch, k.value, case when k.course_id is null then 'missing'
    when k.reviewer_email is distinct from 'subjects-lr-job8-' || a.batch || '-20270101@bot' then 'another save stands'
    when k.value::json->>'common_code' is distinct from a.code then 'another code' else 'filed' end as state
  from asked a left join public.kb_curation k on k.course_id = a.key and k.field = 'subject_decision')
select json_build_object(
  'filed', count(*) filter (where state = 'filed'),
  'by_batch', (select json_object_agg(batch, n order by batch) from (select batch, count(*) filter (where state = 'filed') as n from seen group by batch) b),
  'yes_not_filled_in', count(*) filter (where value like '%SAMS_YES%'),
  'not_filed', count(*) filter (where state <> 'filed'),
  'not_filed_first_40', (select coalesce(json_agg(replace(replace(key, 'SUBJ:', ''), '|credit', '') || ': ' || state order by key), '[]'::json)
    from (select key, state from seen where state <> 'filed' order by key limit 40) f)) from seen;
