-- declared-rows: public.kb_curation 155 max
-- 155 rows for 140 local subject codes at 82 colleges, 767 credit courses, each code filed under its common subject (S881).
-- Sam's yes: __SAMS_YES__
-- The file refuses, with nothing written, if a row still holds the unfilled token: the last statement but one reads it back inside the transaction.
--   Batch 5, 9 rows, 99 credit courses:
--     SMED    Sports Medicine under ATTR, 10 credit courses: college_of_the_sequoias
--     WDTEC   Wood Technology under WWKC, 18 credit courses: laney
--     LARAZ   La Raza Studies under ETHN, 12 credit courses: contra_costa
--     AGS     Agriculture Science under AGRI, 10 credit courses: butte
--     GAD     Game Art & Design under MULT, 9 credit courses: los_angeles_city
--     MEDAS   Medical Assisting under HTEC, 12 credit courses: merritt
--     SURVY   Surveying under ENSP, 10 credit courses: sacramento_city
--     GAD     Game Design under MULT, 9 credit courses: rio_hondo
--     HT      Histotechnology under HTEC, 9 credit courses: mt_san_antonio
--   Batch 6, 10 rows, 98 credit courses:
--     GEOS    Geological Sciences under GEOL, 8 credit courses: chabot
--     BSM     Business Supervision and Management under MGMT, 14 credit courses: ohlone
--     MAP     Medical Administrative Professional under HEIT, 13 credit courses: miracosta
--     HCT     Health Care Technology under HTEC, 10 credit courses: city_of_san_francisco
--     PRPLTEK Process Plant Technology under IMNT, 10 credit courses: los_angeles_trade_technical
--     AUD     Audio Production under MUSC, 9 credit courses: mt_san_jacinto
--     ELTRN   Electrician Trainee under ELEC, 9 credit courses: american_river
--     MOA     Medical Office Assistant under HEIT, 9 credit courses: lake_tahoe_community
--     ESYS    Electronic Systems Technology under ELCT, 8 credit courses: chabot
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
--   Batch 9, 9 rows, 64 credit courses:
--     REC     Recreation under RECR, 6 credit courses: allan_hancock
--     CMPST   Composites under PLST, 5 credit courses: palomar
--     COM     Communication under COMM, 5 credit courses: coalinga
--     ED      Education/Teacher Preparation under EDUC, 5 credit courses: mt_san_jacinto
--     G       Geology under GEOL, 5 credit courses: college_of_the_desert
--     ENG TEK Engineering Technician under ENGT, 12 credit courses: east_los_angeles
--     GAD     Game Art & Design under MULT, 9 credit courses: los_angeles_trade_technical
--     WOD     Woodworking under WWKC, 9 credit courses: mendocino
--     AHS     Allied Health Sciences under HLTH, 8 credit courses: foothill
--   Batch 10, 9 rows, 51 credit courses:
--     MCOMM   Mass Communications under BRDC, 8 credit courses: yuba
--     BC      Business Computing under HEIT, 7 credit courses: coastline_community
--     HLSC    Health Science under HLTH, 7 credit courses: pasadena_city
--     SWM     Solid Waste Management under ENVS, 7 credit courses: los_angeles_trade_technical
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
--   Batch 12, 9 rows, 28 credit courses:
--     NAT     Nursing Assistant Training under HTEC, 4 credit courses: reedley
--     CHEMT   Analytical Chemistry Technician under CHEM, 3 credit courses: modesto_junior
--     CRES    Conflict Resolution under PCST, 3 credit courses: san_diego_city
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
--   Batch 14, 9 rows, 19 credit courses:
--     WOOD    Woodworking under WWKC, 3 credit courses: bakersfield
--     AET     Agriculture Engineering Tech under AGEN, 2 credit courses: coalinga
--     AGVIT   Ag – Viticulture under AGPR, 2 credit courses: shasta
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
--     SRM     Sustainable Resource Management under ENVR, 8 credit courses: irvine_valley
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
--     INDE    Industrial Engineering under ENGR, 1 credit course: cerro_coso_community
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
-- LEFT OUT. 5 rows of these batches go against an earlier answer of Sam's and wait for a word on them:
--   mt_san_jacinto IPP (batch 5, 9 credit courses, staged SLNG): the filing of December 16, 2026 reads these letters as SLNA, Sign Language, American (kb/reference/subjects_d1_peer_votes_2026-12-16.csv, line 33).
--   santa_rosa_junior ESHP (batch 9, 5 credit courses, staged ENTR): the answer of January 1, 2027 keeps small business in Business, and the Entrepreneurship codes of thirteen other colleges read BUSI.
--   skyline ESTM (batch 10, 6 credit courses, staged HVAC): the filing of December 16, 2026 reads these letters as CNST, Construction Technology (kb/reference/subjects_d1_peer_votes_2026-12-16.csv, line 19).
--   mt_san_jacinto HEP (batch 12, 3 credit courses, staged IDST): the answer of November 28, 2026 reads Honors as no common subject (kb/subject_title_hunt/20261128_retired_or_fix.csv).
--   diablo_valley BUSEN (batch 14, 2 credit courses, staged ENTR): the answer of January 1, 2027 keeps small business in Business, and its course 192 stands on BUSI M1283, kept in Business on December 27, 2026.
-- The rows are COBIx's staged files (#3358), batches 5 to 20; the sha256 of each refile.sql:
--   batch 5  830c0ac71104b22e4b4f82d922a35c5ba0942023567dd716ae296c00e195c834
--   batch 6  37d58688cff75067ca5f8cee2f28e860649ae38c22450f26f825aceb3a17a0e7
--   batch 7  4883b698f99986996c1f0899c0681f2c5aa09b7256476d1f4a195a1076e98bbe
--   batch 8  2f30c73059302ab5a5f6fff7b833f00da07b7377254b9e7b22e84af75b586d69
--   batch 9  3b417f06192808850c77bef8964d6019e359287e943244e16b47a792643fb32e
--   batch 10  0b9688b31157333cdc5db720c928e384a7de30480c4bf6e3cd7010cee66cc6c4
--   batch 11  6f28a025b88d5f6e7ae5523ae2d7faba484bfd9826dec108e9cd44d2a6e74d8d
--   batch 12  8bec7b20d713bf556b2d8a32f39c6f96a01faf5a19352ea90249e602c795c382
--   batch 13  5e86738d73ad49a6360deeec6c290a05eb4dbe03eb4bea5a1666701360a0be0a
--   batch 14  6c4aac476e2e7baadf4ab2e9039358444afb5077f1dc7c46c11fdf161aa5e6d7
--   batch 15  86a94597a6fda753f53df5851628b620fecffe14f39082e8fc48ec5f57ba3342
--   batch 16  c4dc571876e3e110fbc63c6dd50fd9f1ac5a59798b60bac75f39f2cffa302321
--   batch 17  c71e17aacd0f50039b0df651b70efa28d928deb16182866dfe1027dc1a1135e4
--   batch 18  725b82c40268f129a8f7574cf4c75052d4778d9fd52f7bb2d677f6a1757ee9ae
--   batch 19  84845898324eae55cf2ffa47e3c881683a61656bd10add0bd835f152ca784819
--   batch 20  12bdd5efabf721a09df490488dc437bef3426e5cec35d2ec225ed2b30b10c72c
-- Two fields of the value differ from them: source and decided_at carry Sam's typed yes and its day.
-- On the Subjects page 118 codes show this common subject already and 37 show another one:
--   contra_costa LARAZ HIST to ETHN, sacramento_city SURVY ENGT to ENSP, miracosta MAP HLTH to HEIT, lake_tahoe_community MOA HTEC to HEIT,
--   bakersfield MEDS RSPT to HTEC, los_medanos MANGT BUSI to MGMT, oxnard MST INDT to BIOL, merced DRON ITIS to UASY, orange_coast MARA INDT to TRNS,
--   palomar CMPST MACH to PLST, foothill AHS ARTS to HLTH, yuba MCOMM FTVE to BRDC, coastline_community BC HTEC to HEIT, laney M/SVN BUSI to MGMT,
--   chaffey CISGAME ITIS to COMP, chaffey IETMECH ROBO to ELMT, palomar ZEVTEC AUTO to DIES, fullerton WELL HLTH to HTEC,
--   lake_tahoe_community COM COMM to BRDC, rio_hondo TCED WELD to OSHA, reedley NAT NRSR to HTEC, cuesta PDS BUSI to MGMT,
--   santa_rosa_junior HLC HTEC to HLTH, santa_monica PV ENVS to HVAC, los_angeles_trade_technical OPMAINT CNSM to IMNT, coalinga AET ENVS to AGEN,
--   allan_hancock MB HTEC to HEIT, norco SCA SCLT to MANU, shasta AGSA AGRI to AGPR, college_of_the_canyons BEERST AGPR to HOSP, oxnard BRS ANTH to ETHN,
--   city_of_san_francisco BSEN BSOT to BUSI, los_angeles_pierce BSICSKL BSKL to COUN, city_of_san_francisco BSMA BSOT to MATH,
--   modesto_junior COLSK LSKL to COUN, cuesta DIST LIBT to COUN, college_of_the_desert LIS BSKL to LIBR.
-- 153 of the older codes are COBI's own picks of November 28, 2026 (kb/subject_title_hunt/20261128_common_picks_tail.csv for 130, and
-- _slate2.csv for 23); long_beach_city BARB and skyline BARB read from the subject map (kb/reference/subject_discipline_map.json).
-- A saved decision is read first (kb/subject_decisions.py, resolve), so the insert alone wins over the pick and over the subject map. was keeps the older code.
-- Each row names one college's listing. The list of December 16, 2026 (kb/reference/subjects_d1_peer_votes_2026-12-16.csv) holds AQUA, BARB and OFFT for other colleges too,
-- and those holds stay.
-- The 104 noncredit courses under these codes keep what they have. No course card changes here.
-- Counted on main 9be39045ff: 767 credit courses, 506 of them on active programs, no count moved since the batches were staged. No earlier file on main
-- holds any of the 155 keys; the live read of the keys is in the receipt (live_read_before).
-- INSERT only, ON CONFLICT DO NOTHING: a key a person saves before the apply keeps that person's save. One cohort for each batch.
-- Privacy (Rule 10 a3): a subject code, a title and the cohort id per row; no student or staff detail. kb/governance_surface_map.json maps
-- the field to DR-25.
-- RECEIPT: kb/migrations/2027-01-02_s881_subject_codes_job8_b5_b20_receipt.json
-- ROLLBACK: kb/migrations/2027-01-02_s881_subject_codes_job8_b5_b20_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:college_of_the_sequoias|SMED|credit', 'subject_decision', '{"common_code":"ATTR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Sports Medicine","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"ATTR","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:laney|WDTEC|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Wood Technology","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:contra_costa|LARAZ|credit', 'subject_decision', '{"common_code":"ETHN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"La Raza Studies","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"HIST","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:butte|AGS|credit', 'subject_decision', '{"common_code":"AGRI","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Agriculture Science","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:los_angeles_city|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:merritt|MEDAS|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Assisting","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:sacramento_city|SURVY|credit', 'subject_decision', '{"common_code":"ENSP","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Surveying","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"ENGT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:rio_hondo|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Game Design","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot'),
  ('SUBJ:mt_san_antonio|HT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Histotechnology","source":"Subjects lightning round job 8 (codes), batch 5; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b5-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:chabot|GEOS|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Geological Sciences","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:ohlone|BSM|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Business Supervision and Management","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"MGMT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:miracosta|MAP|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Administrative Professional","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:city_of_san_francisco|HCT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Care Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|PRPLTEK|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Process Plant Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:mt_san_jacinto|AUD|credit', 'subject_decision', '{"common_code":"MUSC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Audio Production","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"MUSC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:american_river|ELTRN|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electrician Trainee","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ELEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:lake_tahoe_community|MOA|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Office Assistant","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:chabot|ESYS|credit', 'subject_decision', '{"common_code":"ELCT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electronic Systems Technology","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ELCT","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot'),
  ('SUBJ:city_of_san_francisco|PHST|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Philippine Studies","source":"Subjects lightning round job 8 (codes), batch 6; owner ruling: __SAMS_YES__","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b6-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:long_beach_city|BARB|credit', 'subject_decision', '{"common_code":"BARB","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Barbering","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"BARB","common_source":"subject_map"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:evergreen_valley|EDIT|credit', 'subject_decision', '{"common_code":"EDTC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Educational Instructional Technology","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"EDTC","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:lemoore|ELET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Electrical","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"ELET","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:lemoore|MM|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Maintenance Mechanics","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:bakersfield|MEDS|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Science","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"RSPT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:san_diego_miramar|MLTT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Laboratory Technician Training","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:merced|AOM|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Administrative Office Management","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:los_medanos|MANGT|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Management and Supervision","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:oxnard|MST|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Marine Studies","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"INDT","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot'),
  ('SUBJ:yuba|SPECH|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 7; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b7-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:merced|DRON|credit', 'subject_decision', '{"common_code":"UASY","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Drone Technology","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:west_los_angeles|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Game Art and Design","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:butte|HIM|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Information Management","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"HEIT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:cerro_coso_community|SORL|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Sustainable Outdoor Recreation Leadership","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:orange_coast|MARA|credit', 'subject_decision', '{"common_code":"TRNS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Marine Activities","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"INDT","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:folsom_lake|MEDTEC|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Technology","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:merritt|HLTOC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Professions and Occupations","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:orange_coast|INHL|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Integrative Health","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:cerritos|NPD|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"New Product Development","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"MANU","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot'),
  ('SUBJ:sacramento_city|RAILR|credit', 'subject_decision', '{"common_code":"TRNS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Railroad Operations","source":"Subjects lightning round job 8 (codes), batch 8; owner ruling: __SAMS_YES__","was":{"common_code":"TRNS","common_source":"cobi"}}', 'subjects-lr-job8-b8-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:allan_hancock|REC|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Recreation","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:palomar|CMPST|credit', 'subject_decision', '{"common_code":"PLST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Composites","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"MACH","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:coalinga|COM|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:mt_san_jacinto|ED|credit', 'subject_decision', '{"common_code":"EDUC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Education/Teacher Preparation","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"EDUC","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:college_of_the_desert|G|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Geology","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:east_los_angeles|ENG TEK|credit', 'subject_decision', '{"common_code":"ENGT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Engineering Technician","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"ENGT","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:mendocino|WOD|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Woodworking","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot'),
  ('SUBJ:foothill|AHS|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Allied Health Sciences","source":"Subjects lightning round job 8 (codes), batch 9; owner ruling: __SAMS_YES__","was":{"common_code":"ARTS","common_source":"cobi"}}', 'subjects-lr-job8-b9-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:yuba|MCOMM|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Mass Communications","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:coastline_community|BC|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Business Computing","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:pasadena_city|HLSC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Science","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|SWM|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Solid Waste Management","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:college_of_the_redwoods|AQUA|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Aquaculture","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:laney|M/SVN|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Management & Supervision","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:chaffey|CISGAME|credit', 'subject_decision', '{"common_code":"COMP","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computer Information Systems: Game Development","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:lemoore|COM|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot'),
  ('SUBJ:chaffey|IETMECH|credit', 'subject_decision', '{"common_code":"ELMT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Electrical Technology: Mechatronics","source":"Subjects lightning round job 8 (codes), batch 10; owner ruling: __SAMS_YES__","was":{"common_code":"ROBO","common_source":"cobi"}}', 'subjects-lr-job8-b10-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:solano_community|OCED|credit', 'subject_decision', '{"common_code":"WEXP","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Occupational Education","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"WEXP","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|ORTH|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Orthopedic Technology","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:palomar|ZEVTEC|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Zero Emissions Vehicle Technology","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"AUTO","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:fullerton|WELL|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Wellness","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|RDIO|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radio","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"BRDC","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:lake_tahoe_community|COM|credit', 'subject_decision', '{"common_code":"BRDC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Communications","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:lake_tahoe_community|PEH|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Physical Education-Health","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:rio_hondo|TCED|credit', 'subject_decision', '{"common_code":"OSHA","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Technical Education","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"WELD","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:coalinga|IMT|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Mechanics Tech","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"IMNT","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot'),
  ('SUBJ:santa_ana|INFO|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Information Studies","source":"Subjects lightning round job 8 (codes), batch 11; owner ruling: __SAMS_YES__","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b11-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:reedley|NAT|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Nursing Assistant Training","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"NRSR","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:modesto_junior|CHEMT|credit', 'subject_decision', '{"common_code":"CHEM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Analytical Chemistry Technician","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"CHEM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:san_diego_city|CRES|credit', 'subject_decision', '{"common_code":"PCST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Conflict Resolution","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"PCST","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:san_bernardino_valley|PSYTCH|credit', 'subject_decision', '{"common_code":"NURP","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Psychiatric Technology","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"NURP","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:college_of_the_desert|RED|credit', 'subject_decision', '{"common_code":"REAL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Real Estate Development","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"REAL","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:clovis_community|REHT|credit', 'subject_decision', '{"common_code":"RHAB","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Rehabilitation Aide","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"RHAB","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:palo_verde|SPE|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:woodland_community|SPECH|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Communication","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot'),
  ('SUBJ:citrus|SPWG|credit', 'subject_decision', '{"common_code":"DIES","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Stationary Power Generation","source":"Subjects lightning round job 8 (codes), batch 12; owner ruling: __SAMS_YES__","was":{"common_code":"DIES","common_source":"cobi"}}', 'subjects-lr-job8-b12-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:merced|VIRT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Virtual Office","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:cuesta|PDS|credit', 'subject_decision', '{"common_code":"MGMT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Professional Development Studies","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"BUSI","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:el_camino|GPM|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Games and Playable Media","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:skyline|BARB|credit', 'subject_decision', '{"common_code":"BARB","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Barbering","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"BARB","common_source":"subject_map"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ST MAIN|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Street Maintenance","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"CNST","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:southwestern|ES/S|credit', 'subject_decision', '{"common_code":"PEDS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Exercise Science/Specialized","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"PEDS","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:santa_rosa_junior|HLC|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Care","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:santa_monica|PV|credit', 'subject_decision', '{"common_code":"HVAC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Photovoltaic Systems","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:college_of_alameda|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Library Information Studies","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|OPMAINT|credit', 'subject_decision', '{"common_code":"IMNT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Engineer-Operator/Maintenance","source":"Subjects lightning round job 8 (codes), batch 13; owner ruling: __SAMS_YES__","was":{"common_code":"CNSM","common_source":"cobi"}}', 'subjects-lr-job8-b13-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:bakersfield|WOOD|credit', 'subject_decision', '{"common_code":"WWKC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Woodworking","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"WWKC","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:coalinga|AET|credit', 'subject_decision', '{"common_code":"AGEN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Agriculture Engineering Tech","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:shasta|AGVIT|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Ag – Viticulture","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:college_of_the_redwoods|CET|credit', 'subject_decision', '{"common_code":"ELET","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computers & Electronics Tech","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"ELET","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:college_of_the_sequoias|CINA|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Cinema Arts","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:lemoore|DIME|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"User Experience Design","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:rio_hondo|DSCI|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Data Science","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:copper_mountain|G|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Geology","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot'),
  ('SUBJ:east_los_angeles|GAD|credit', 'subject_decision', '{"common_code":"MULT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Game Art & Design","source":"Subjects lightning round job 8 (codes), batch 14; owner ruling: __SAMS_YES__","was":{"common_code":"MULT","common_source":"cobi"}}', 'subjects-lr-job8-b14-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:long_beach_city|LEARN|credit', 'subject_decision', '{"common_code":"LSKL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Learning and Academic Resources","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:riverside_city|MIL|credit', 'subject_decision', '{"common_code":"MILS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Military Science","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"MILS","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:antelope_valley|REC|credit', 'subject_decision', '{"common_code":"RECR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Recreational Leadership","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"RECR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:modesto_junior|ELIC|credit', 'subject_decision', '{"common_code":"ESOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"English Language Instruction for College","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"ESOL","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:irvine_valley|SRM|credit', 'subject_decision', '{"common_code":"ENVR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Sustainable Resource Management","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"ENVR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ELECL|credit', 'subject_decision', '{"common_code":"ELEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Power Line Mech Trne","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"ELEC","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:santiago_canyon|INFO|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Information Studies","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:norco|ALR|credit', 'subject_decision', '{"common_code":"READ","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Reading (Academic Literacy and Reading)","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:allan_hancock|MB|credit', 'subject_decision', '{"common_code":"HEIT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Medical Billing","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot'),
  ('SUBJ:norco|SCA|credit', 'subject_decision', '{"common_code":"MANU","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Supply Chain Automation","source":"Subjects lightning round job 8 (codes), batch 15; owner ruling: __SAMS_YES__","was":{"common_code":"SCLT","common_source":"cobi"}}', 'subjects-lr-job8-b15-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:copper_mountain|SP|credit', 'subject_decision', '{"common_code":"COMM","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Speech","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"COMM","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:merced|ALLH|credit', 'subject_decision', '{"common_code":"HTEC","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Allied Health","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"HTEC","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:moreno_valley|ALR|credit', 'subject_decision', '{"common_code":"READ","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Academic Literacy and Reading","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"READ","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:monterey_peninsula|ARTV|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Art - Video","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:college_of_the_canyons|CCE|credit', 'subject_decision', '{"common_code":"IDST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Civic Engagement and Community-Based Learning","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"IDST","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:modesto_junior|ENSCI|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Sciences","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:coastline_community|MCOM|credit', 'subject_decision', '{"common_code":"FTVE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Radio, TV, Film","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"FTVE","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:oxnard|PG|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Personal Growth","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:mt_san_antonio|AGAG|credit', 'subject_decision', '{"common_code":"AGRI","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Agriculture: General Subjects","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot'),
  ('SUBJ:shasta|AGSA|credit', 'subject_decision', '{"common_code":"AGPR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Ag – Sustainable Agriculture","source":"Subjects lightning round job 8 (codes), batch 16; owner ruling: __SAMS_YES__","was":{"common_code":"AGRI","common_source":"cobi"}}', 'subjects-lr-job8-b16-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:moorpark|ANPH|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Anatomy and Physiology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:ventura|ANPH|credit', 'subject_decision', '{"common_code":"BIOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Anatomy/Physiology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BIOL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:mt_san_antonio|APIS|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Asian American and Pacific Islander Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:barstow_community|BCTT|credit', 'subject_decision', '{"common_code":"CNST","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Building Construction Trade Technology","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"CNST","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:college_of_the_canyons|BEERST|credit', 'subject_decision', '{"common_code":"HOSP","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Beer Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"AGPR","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:oxnard|BRS|credit', 'subject_decision', '{"common_code":"ETHN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Border Studies","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"ANTH","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:city_of_san_francisco|BSEN|credit', 'subject_decision', '{"common_code":"BUSI","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Business English","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:los_angeles_pierce|BSICSKL|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Basic Skills","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:city_of_san_francisco|BSMA|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Business Mathematics","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot'),
  ('SUBJ:copper_mountain|BUAA|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Business – Administrative","source":"Subjects lightning round job 8 (codes), batch 17; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b17-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:chaffey|CISHDSP|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computer Information Systems Hardware","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:mt_san_antonio|CISM|credit', 'subject_decision', '{"common_code":"ITIS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Computer Information Systems: Management","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"ITIS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:san_joaquin_delta|CIVIL|credit', 'subject_decision', '{"common_code":"HUMA","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Civilization","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"HUMA","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:city_of_san_francisco|CLAS|credit', 'subject_decision', '{"common_code":"CLAS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Classics","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"CLAS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:modesto_junior|COLSK|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"College Skills","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"LSKL","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:cuesta|DIST|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Distance","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"LIBT","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:santa_rosa_junior|ENST|credit', 'subject_decision', '{"common_code":"ENVS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Technology","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"ENVS","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:los_angeles_harbor|ENV|credit', 'subject_decision', '{"common_code":"ARCH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Design","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"ARCH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|ENV|credit', 'subject_decision', '{"common_code":"ARCH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Environmental Design","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"ARCH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot'),
  ('SUBJ:modesto_junior|FAMLF|credit', 'subject_decision', '{"common_code":"FCSH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Family Life","source":"Subjects lightning round job 8 (codes), batch 18; owner ruling: __SAMS_YES__","was":{"common_code":"FCSH","common_source":"cobi"}}', 'subjects-lr-job8-b18-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:san_jose_city|HEALTH SCIENCE (HSCI)|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Science","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:san_jose_city|HEALTH SCIENCES (HSCI)|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Sciences","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:santa_rosa_junior|HLE|credit', 'subject_decision', '{"common_code":"HLTH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Health Education","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"HLTH","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:modesto_junior|HUMSR|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Social Work and Human Services","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:cerro_coso_community|INDE|credit', 'subject_decision', '{"common_code":"ENGR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Industrial Engineering","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"ENGR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:city_of_san_francisco|LI S|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Library Information Skills","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:santa_rosa_junior|LIR|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Library & Information Resource","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"LIBR","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:college_of_the_desert|LIS|credit', 'subject_decision', '{"common_code":"LIBR","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Library & Information Studies","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"BSKL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:fullerton|METL|credit', 'subject_decision', '{"common_code":"METL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Metallurgy","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"METL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot'),
  ('SUBJ:irvine_valley|MS|credit', 'subject_decision', '{"common_code":"GEOL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Marine Science","source":"Subjects lightning round job 8 (codes), batch 19; owner ruling: __SAMS_YES__","was":{"common_code":"GEOL","common_source":"cobi"}}', 'subjects-lr-job8-b19-20270101@bot')
on conflict (course_id, field) do nothing;

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('SUBJ:glendale_community|MTLGY|credit', 'subject_decision', '{"common_code":"METL","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Metallurgy","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"METL","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:los_angeles_trade_technical|OFF MCH|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Office Machines","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:porterville|OFFT|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:long_beach_city|OSHA|credit', 'subject_decision', '{"common_code":"OSHA","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Occupational Safety Health Administration","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"OSHA","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:mt_san_jacinto|OTEC|credit', 'subject_decision', '{"common_code":"BSOT","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Office Technology","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"BSOT","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:college_of_the_siskiyous|PEFI|credit', 'subject_decision', '{"common_code":"KINE","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Physical Education Fitness","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"KINE","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:sierra|RISE|credit', 'subject_decision', '{"common_code":"COUN","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Rise","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"COUN","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:west_valley|SJST|credit', 'subject_decision', '{"common_code":"ETHS","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Social Justice Studies","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"ETHS","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:san_bernardino_valley|TECALC|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Technical Calculations","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot'),
  ('SUBJ:bakersfield|TECM|credit', 'subject_decision', '{"common_code":"MATH","decided_at":"__SAMS_YES_DAY__","decided_by":"Sam","local_title":"Technical Mathematics","source":"Subjects lightning round job 8 (codes), batch 20; owner ruling: __SAMS_YES__","was":{"common_code":"MATH","common_source":"cobi"}}', 'subjects-lr-job8-b20-20270101@bot')
on conflict (course_id, field) do nothing;

-- Refuse while the yes is not filled in: the cast fails when any row just filed still holds the token, and the whole file rolls back.
select cast('refused, nothing written: the yes is not filled in, rows ' || count(*) as integer) as refused
  from public.kb_curation
 where reviewer_email in ('subjects-lr-job8-b5-20270101@bot', 'subjects-lr-job8-b6-20270101@bot', 'subjects-lr-job8-b7-20270101@bot', 'subjects-lr-job8-b8-20270101@bot', 'subjects-lr-job8-b9-20270101@bot', 'subjects-lr-job8-b10-20270101@bot', 'subjects-lr-job8-b11-20270101@bot', 'subjects-lr-job8-b12-20270101@bot', 'subjects-lr-job8-b13-20270101@bot', 'subjects-lr-job8-b14-20270101@bot', 'subjects-lr-job8-b15-20270101@bot', 'subjects-lr-job8-b16-20270101@bot', 'subjects-lr-job8-b17-20270101@bot', 'subjects-lr-job8-b18-20270101@bot', 'subjects-lr-job8-b19-20270101@bot', 'subjects-lr-job8-b20-20270101@bot') and value like '%SAMS_YES%'
having count(*) > 0;

-- Read back (expect filed 155, not_filed 0, yes_not_filled_in 0; the receipt's done_when holds the count of each batch). A key with no row
-- reads missing, and a key a person saved first reads another save stands.
with asked(key, batch, code) as (values
  ('SUBJ:allan_hancock|MB|credit', 15, 'HEIT'),
  ('SUBJ:allan_hancock|REC|credit', 9, 'RECR'),
  ('SUBJ:american_river|ELTRN|credit', 6, 'ELEC'),
  ('SUBJ:antelope_valley|REC|credit', 15, 'RECR'),
  ('SUBJ:bakersfield|MEDS|credit', 7, 'HTEC'),
  ('SUBJ:bakersfield|TECM|credit', 20, 'MATH'),
  ('SUBJ:bakersfield|WOOD|credit', 14, 'WWKC'),
  ('SUBJ:barstow_community|BCTT|credit', 17, 'CNST'),
  ('SUBJ:butte|AGS|credit', 5, 'AGRI'),
  ('SUBJ:butte|HIM|credit', 8, 'HEIT'),
  ('SUBJ:cerritos|NPD|credit', 8, 'MANU'),
  ('SUBJ:cerro_coso_community|INDE|credit', 19, 'ENGR'),
  ('SUBJ:cerro_coso_community|SORL|credit', 8, 'RECR'),
  ('SUBJ:chabot|ESYS|credit', 6, 'ELCT'),
  ('SUBJ:chabot|GEOS|credit', 6, 'GEOL'),
  ('SUBJ:chaffey|CISGAME|credit', 10, 'COMP'),
  ('SUBJ:chaffey|CISHDSP|credit', 18, 'ITIS'),
  ('SUBJ:chaffey|IETMECH|credit', 10, 'ELMT'),
  ('SUBJ:citrus|SPWG|credit', 12, 'DIES'),
  ('SUBJ:city_of_san_francisco|BSEN|credit', 17, 'BUSI'),
  ('SUBJ:city_of_san_francisco|BSMA|credit', 17, 'MATH'),
  ('SUBJ:city_of_san_francisco|CLAS|credit', 18, 'CLAS'),
  ('SUBJ:city_of_san_francisco|HCT|credit', 6, 'HTEC'),
  ('SUBJ:city_of_san_francisco|LI S|credit', 19, 'LIBR'),
  ('SUBJ:city_of_san_francisco|PHST|credit', 6, 'ETHS'),
  ('SUBJ:clovis_community|REHT|credit', 12, 'RHAB'),
  ('SUBJ:coalinga|AET|credit', 14, 'AGEN'),
  ('SUBJ:coalinga|COM|credit', 9, 'COMM'),
  ('SUBJ:coalinga|IMT|credit', 11, 'IMNT'),
  ('SUBJ:coastline_community|BC|credit', 10, 'HEIT'),
  ('SUBJ:coastline_community|MCOM|credit', 16, 'FTVE'),
  ('SUBJ:college_of_alameda|LIS|credit', 13, 'LIBR'),
  ('SUBJ:college_of_the_canyons|BEERST|credit', 17, 'HOSP'),
  ('SUBJ:college_of_the_canyons|CCE|credit', 16, 'IDST'),
  ('SUBJ:college_of_the_desert|G|credit', 9, 'GEOL'),
  ('SUBJ:college_of_the_desert|LIS|credit', 19, 'LIBR'),
  ('SUBJ:college_of_the_desert|RED|credit', 12, 'REAL'),
  ('SUBJ:college_of_the_redwoods|AQUA|credit', 10, 'AGPR'),
  ('SUBJ:college_of_the_redwoods|CET|credit', 14, 'ELET'),
  ('SUBJ:college_of_the_sequoias|CINA|credit', 14, 'FTVE'),
  ('SUBJ:college_of_the_sequoias|SMED|credit', 5, 'ATTR'),
  ('SUBJ:college_of_the_siskiyous|PEFI|credit', 20, 'KINE'),
  ('SUBJ:contra_costa|LARAZ|credit', 5, 'ETHN'),
  ('SUBJ:copper_mountain|BUAA|credit', 17, 'BSOT'),
  ('SUBJ:copper_mountain|G|credit', 14, 'GEOL'),
  ('SUBJ:copper_mountain|SP|credit', 16, 'COMM'),
  ('SUBJ:cuesta|DIST|credit', 18, 'COUN'),
  ('SUBJ:cuesta|PDS|credit', 13, 'MGMT'),
  ('SUBJ:east_los_angeles|ENG TEK|credit', 9, 'ENGT'),
  ('SUBJ:east_los_angeles|GAD|credit', 14, 'MULT'),
  ('SUBJ:el_camino|GPM|credit', 13, 'MULT'),
  ('SUBJ:evergreen_valley|EDIT|credit', 7, 'EDTC'),
  ('SUBJ:folsom_lake|MEDTEC|credit', 8, 'HTEC'),
  ('SUBJ:foothill|AHS|credit', 9, 'HLTH'),
  ('SUBJ:fullerton|METL|credit', 19, 'METL'),
  ('SUBJ:fullerton|WELL|credit', 11, 'HTEC'),
  ('SUBJ:glendale_community|MTLGY|credit', 20, 'METL'),
  ('SUBJ:irvine_valley|MS|credit', 19, 'GEOL'),
  ('SUBJ:irvine_valley|SRM|credit', 15, 'ENVR'),
  ('SUBJ:lake_tahoe_community|COM|credit', 11, 'BRDC'),
  ('SUBJ:lake_tahoe_community|MOA|credit', 6, 'HEIT'),
  ('SUBJ:lake_tahoe_community|PEH|credit', 11, 'HLTH'),
  ('SUBJ:laney|M/SVN|credit', 10, 'MGMT'),
  ('SUBJ:laney|WDTEC|credit', 5, 'WWKC'),
  ('SUBJ:lemoore|COM|credit', 10, 'COMM'),
  ('SUBJ:lemoore|DIME|credit', 14, 'MULT'),
  ('SUBJ:lemoore|ELET|credit', 7, 'ELET'),
  ('SUBJ:lemoore|MM|credit', 7, 'IMNT'),
  ('SUBJ:long_beach_city|BARB|credit', 7, 'BARB'),
  ('SUBJ:long_beach_city|LEARN|credit', 15, 'LSKL'),
  ('SUBJ:long_beach_city|OSHA|credit', 20, 'OSHA'),
  ('SUBJ:los_angeles_city|GAD|credit', 5, 'MULT'),
  ('SUBJ:los_angeles_harbor|ENV|credit', 18, 'ARCH'),
  ('SUBJ:los_angeles_pierce|BSICSKL|credit', 17, 'COUN'),
  ('SUBJ:los_angeles_trade_technical|ELECL|credit', 15, 'ELEC'),
  ('SUBJ:los_angeles_trade_technical|ENV|credit', 18, 'ARCH'),
  ('SUBJ:los_angeles_trade_technical|GAD|credit', 9, 'MULT'),
  ('SUBJ:los_angeles_trade_technical|OFF MCH|credit', 20, 'BSOT'),
  ('SUBJ:los_angeles_trade_technical|OPMAINT|credit', 13, 'IMNT'),
  ('SUBJ:los_angeles_trade_technical|PRPLTEK|credit', 6, 'IMNT'),
  ('SUBJ:los_angeles_trade_technical|ST MAIN|credit', 13, 'CNST'),
  ('SUBJ:los_angeles_trade_technical|SWM|credit', 10, 'ENVS'),
  ('SUBJ:los_medanos|MANGT|credit', 7, 'MGMT'),
  ('SUBJ:mendocino|WOD|credit', 9, 'WWKC'),
  ('SUBJ:merced|ALLH|credit', 16, 'HTEC'),
  ('SUBJ:merced|AOM|credit', 7, 'BSOT'),
  ('SUBJ:merced|DRON|credit', 8, 'UASY'),
  ('SUBJ:merced|VIRT|credit', 13, 'BSOT'),
  ('SUBJ:merritt|HLTOC|credit', 8, 'HLTH'),
  ('SUBJ:merritt|MEDAS|credit', 5, 'HTEC'),
  ('SUBJ:miracosta|MAP|credit', 6, 'HEIT'),
  ('SUBJ:modesto_junior|CHEMT|credit', 12, 'CHEM'),
  ('SUBJ:modesto_junior|COLSK|credit', 18, 'COUN'),
  ('SUBJ:modesto_junior|ELIC|credit', 15, 'ESOL'),
  ('SUBJ:modesto_junior|ENSCI|credit', 16, 'BIOL'),
  ('SUBJ:modesto_junior|FAMLF|credit', 18, 'FCSH'),
  ('SUBJ:modesto_junior|HUMSR|credit', 19, 'COUN'),
  ('SUBJ:monterey_peninsula|ARTV|credit', 16, 'FTVE'),
  ('SUBJ:moorpark|ANPH|credit', 17, 'BIOL'),
  ('SUBJ:moreno_valley|ALR|credit', 16, 'READ'),
  ('SUBJ:mt_san_antonio|AGAG|credit', 16, 'AGRI'),
  ('SUBJ:mt_san_antonio|APIS|credit', 17, 'ETHS'),
  ('SUBJ:mt_san_antonio|CISM|credit', 18, 'ITIS'),
  ('SUBJ:mt_san_antonio|HT|credit', 5, 'HTEC'),
  ('SUBJ:mt_san_jacinto|AUD|credit', 6, 'MUSC'),
  ('SUBJ:mt_san_jacinto|ED|credit', 9, 'EDUC'),
  ('SUBJ:mt_san_jacinto|OTEC|credit', 20, 'BSOT'),
  ('SUBJ:norco|ALR|credit', 15, 'READ'),
  ('SUBJ:norco|SCA|credit', 15, 'MANU'),
  ('SUBJ:ohlone|BSM|credit', 6, 'MGMT'),
  ('SUBJ:orange_coast|INHL|credit', 8, 'HLTH'),
  ('SUBJ:orange_coast|MARA|credit', 8, 'TRNS'),
  ('SUBJ:oxnard|BRS|credit', 17, 'ETHN'),
  ('SUBJ:oxnard|MST|credit', 7, 'BIOL'),
  ('SUBJ:oxnard|PG|credit', 16, 'COUN'),
  ('SUBJ:palo_verde|SPE|credit', 12, 'COMM'),
  ('SUBJ:palomar|CMPST|credit', 9, 'PLST'),
  ('SUBJ:palomar|ZEVTEC|credit', 11, 'DIES'),
  ('SUBJ:pasadena_city|HLSC|credit', 10, 'HLTH'),
  ('SUBJ:porterville|OFFT|credit', 20, 'BSOT'),
  ('SUBJ:reedley|NAT|credit', 12, 'HTEC'),
  ('SUBJ:rio_hondo|DSCI|credit', 14, 'MATH'),
  ('SUBJ:rio_hondo|GAD|credit', 5, 'MULT'),
  ('SUBJ:rio_hondo|ORTH|credit', 11, 'HTEC'),
  ('SUBJ:rio_hondo|RDIO|credit', 11, 'BRDC'),
  ('SUBJ:rio_hondo|TCED|credit', 11, 'OSHA'),
  ('SUBJ:riverside_city|MIL|credit', 15, 'MILS'),
  ('SUBJ:sacramento_city|RAILR|credit', 8, 'TRNS'),
  ('SUBJ:sacramento_city|SURVY|credit', 5, 'ENSP'),
  ('SUBJ:san_bernardino_valley|PSYTCH|credit', 12, 'NURP'),
  ('SUBJ:san_bernardino_valley|TECALC|credit', 20, 'MATH'),
  ('SUBJ:san_diego_city|CRES|credit', 12, 'PCST'),
  ('SUBJ:san_diego_miramar|MLTT|credit', 7, 'HTEC'),
  ('SUBJ:san_joaquin_delta|CIVIL|credit', 18, 'HUMA'),
  ('SUBJ:san_jose_city|HEALTH SCIENCE (HSCI)|credit', 19, 'HLTH'),
  ('SUBJ:san_jose_city|HEALTH SCIENCES (HSCI)|credit', 19, 'HLTH'),
  ('SUBJ:santa_ana|INFO|credit', 11, 'LIBR'),
  ('SUBJ:santa_monica|PV|credit', 13, 'HVAC'),
  ('SUBJ:santa_rosa_junior|ENST|credit', 18, 'ENVS'),
  ('SUBJ:santa_rosa_junior|HLC|credit', 13, 'HLTH'),
  ('SUBJ:santa_rosa_junior|HLE|credit', 19, 'HLTH'),
  ('SUBJ:santa_rosa_junior|LIR|credit', 19, 'LIBR'),
  ('SUBJ:santiago_canyon|INFO|credit', 15, 'LIBR'),
  ('SUBJ:shasta|AGSA|credit', 16, 'AGPR'),
  ('SUBJ:shasta|AGVIT|credit', 14, 'AGPR'),
  ('SUBJ:sierra|RISE|credit', 20, 'COUN'),
  ('SUBJ:skyline|BARB|credit', 13, 'BARB'),
  ('SUBJ:solano_community|OCED|credit', 11, 'WEXP'),
  ('SUBJ:southwestern|ES/S|credit', 13, 'PEDS'),
  ('SUBJ:ventura|ANPH|credit', 17, 'BIOL'),
  ('SUBJ:west_los_angeles|GAD|credit', 8, 'MULT'),
  ('SUBJ:west_valley|SJST|credit', 20, 'ETHS'),
  ('SUBJ:woodland_community|SPECH|credit', 12, 'COMM'),
  ('SUBJ:yuba|MCOMM|credit', 10, 'BRDC'),
  ('SUBJ:yuba|SPECH|credit', 7, 'COMM')),
seen as (
  select a.key, a.batch, k.value, case when k.course_id is null then 'missing'
    when k.reviewer_email is distinct from 'subjects-lr-job8-b' || a.batch || '-20270101@bot' then 'another save stands'
    when k.value::json->>'common_code' is distinct from a.code then 'another code' else 'filed' end as state
  from asked a left join public.kb_curation k on k.course_id = a.key and k.field = 'subject_decision')
select json_build_object(
  'filed', count(*) filter (where state = 'filed'),
  'by_batch', (select json_object_agg(batch, n order by batch) from (select batch, count(*) filter (where state = 'filed') as n from seen group by batch) b),
  'yes_not_filled_in', count(*) filter (where value like '%SAMS_YES%'),
  'not_filed', count(*) filter (where state <> 'filed'),
  'not_filed_first_40', (select coalesce(json_agg(replace(replace(key, 'SUBJ:', ''), '|credit', '') || ': ' || state order by key), '[]'::json)
    from (select key, state from seen where state <> 'filed' order by key limit 40) f)) from seen;
