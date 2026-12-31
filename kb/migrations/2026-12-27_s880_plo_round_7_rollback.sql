-- declared-rows: public.program_requirement_records 128
-- Rollback for kb/migrations/2026-12-27_s880_plo_round_7.sql (S880), NOT applied. One statement a college,
-- each found by its batch in checks->'plo_handover'->>'batch': the rows get their empty outcome lists again and lose the
-- key, only while their outcomes are still the ones the load left. A statement restores all its rows or raises. To take
-- back one college alone, keep its statement and set the first line to its number of rows.

-- Mt. San Antonio College: 3 rows.
with v(control_number, after) as (values
  ('11595', '["I am able to describe the basic accounting system and how it is used to serve business needs.","I am able to define and outline the key principles of continuous quality management.","I am able to contrast quality management theory and previous management thought."]'::jsonb),
  ('11596', '["Define organizational culture, socialization, and mentoring.","Apply management concepts and functions.","Explain theory and practical application of Equal Employment Opportunity current employment laws."]'::jsonb),
  ('24107', '["Students will identify how governments influence trade.","Students will list and explain the foundations upon which business is built and the economic challenges facing the United States.","Students will develop a working knowledge of marketing terminology."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Mt. San Antonio College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_mt_san_antonio_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 3
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 3 restored')::int::text::json end as returned;

-- Palomar College: 1 rows.
with v(control_number, after) as (values
  ('42250', '["Screen Print a simple design using standard industry practices.","Students will be able to print a mulit-color screen print job using spot colors"]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Palomar College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_palomar_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Berkeley City College: 20 rows.
with v(control_number, after) as (values
  ('31138', '["Write well organized, well developed, effective, well edited, logically sound, and clear essays","Apply active reading strategies in order to critically analyze texts","Effectively analyze literature — fiction, poetry, drama, and creative non-fiction — in light of historical context, critical theories, and formal elements"]'::jsonb),
  ('31984', '["Define core concepts in the study of political science (such as government, regime, state, institutions, sovereignty, constitution, democracy, authoritarianism, justice, and globalization).","Discuss the institutional structures that produce and maintain political and social inequalities.","Identify, compare, and contrast major theoretical perspectives in the discipline."]'::jsonb),
  ('33548', '["Examine real world choices presented to individuals, households, firms, and governments by applying, and explaining, economic terms, concepts, and models used in macroeconomics and microeconomics.","Evaluate economic models to explore the relationship of incentives, exogenous events, and policy proposals on decision-making by individuals, households, and businesses.","Evaluate economic models to explore the consequences of macroeconomic events and macroeconomic policy proposals on macroeconomic indicators."]'::jsonb),
  ('37850', '["Assemble a portfolio of strong drawings, paintings, sculptures or digital media that demonstrate skill and understanding of techniques in various media.","Assemble a portfolio of strong drawings, paintings, sculptures or digital media that combine personal style and technical skills to create provocative, insightful, and inventive compositions.","Write a visual analysis/ critique of their own and others’ art on both form and content, and its relation to a historical and global context.","Produce artwork in various media reflecting an understanding of line, shape, value, texture, space, color, scale, proportion, balance, mood, movement, mass, and emphasis."]'::jsonb),
  ('37851', '["Identify, examine, and assess representative works of art and architecture from prehistory through contemporary art employing appropriate art historical terminology.","Analyze, discuss, and differentiate works of art and architecture in terms of historical context and cultural values.","Analyze, discuss, and differentiate the roles of art, architecture, and the artist from prehistory through contemporary art."]'::jsonb),
  ('39386', '["Define the core concepts of sociology.","Describe the interpersonal, institutional, cultural and structural mechanisms that produce and maintain inequality.","Identify, compare, and contrast the major theoretical perspectives in the discipline."]'::jsonb),
  ('39856', '["Explain core concepts of anthropology including biological, archaeological, and social cultural subfields.","Demonstrate skills in the scientific methods used by contemporary anthropologists.","Describe an appreciation for the biological, historical, and cultural diversity of our world."]'::jsonb),
  ('40244', '["Use grammar and vocabulary to demonstrate oral competence in the Spanish language.","Use grammar and vocabulary to demonstrate written competence in the Spanish language.","Describe the culture(s) of the Spanish-speaking world.","Interpret Spanish-language texts according to their cultural, literary and/or linguistic content."]'::jsonb),
  ('41766', '["Analyze a business situation and recommend a solution or plan for improvement, applying legal and ethical principles in business decision making.","Obtain information related to the profession using traditional and electronic sources. Synthesize the information into a business report.","Analyze data and prepare common business and personal financial reports.","Analyze impact of globalization on culture, politics, and economics"]'::jsonb),
  ('41794', '["Demonstrate knowledge of the historical process within particular fields of history and effectively link historical cause and effect","Apply historical methodology and critical thinking in order to analyze primary and secondary sources and historical arguments","Interpret the diverse historical forces which have shaped the past and inform the content of the present"]'::jsonb),
  ('41795', '["Analyze major psychological theories and concepts.","Read critically and write effective essays.","Analyze and utilize empirical findings."]'::jsonb),
  ('41796', '["Define concepts in global studies (e.g., globalization, interdependence, development, regional and cultural diversity, inequality, world problems, states and international organizations).","Identify, analyze, and discuss the global dimensions to various cultural, social, geographic, economic, and/or political issues, past and present.","Demonstrate skills in the methods and theories used to study global topics."]'::jsonb),
  ('41834', '["Synthesize research-based theories, including principles and practices of child and adolescent development and learning.","Utilize critical thinking skills to analyze, evaluate, and make decisions concerning complex contemporary issues and the interactions among individuals and across societies.","Use scientific methodologies to analyze human development from infancy through adolescence.","Demonstrate knowledge of development in all learning domains from conception through adolescence, including knowledge about typical and atypical development."]'::jsonb),
  ('41867', '["Demonstrate fundamental understanding of mental health crisis management, including obtaining the Mental Health First Aid Certificate (MHFA) issues by the National Council on Mental Wellbeing","Demonstrate awareness of trauma-informed self-care","Demonstrate entry-level group and individual facilitation skills."]'::jsonb),
  ('41869', '["Demonstrate novice/entry-level understanding of Community Health Worker Core Consensus (3C) core competencies: Communication, Interpersonal and Relationship-Building, Service Coordination and Navigation, Capacity Building, Advocacy, Education and Facilitation, Individual and Community Assessment, Outreach, Professional Conduct, Evaluation and Research, Knowledge Base.","Demonstrate proficiency in essential computer and software skills appropriate for entry-level position in Social Work and Human Services."]'::jsonb),
  ('41902', '["Demonstrate skills in the scientific methods used in the biological sciences.","Explain core concepts of biology: chemical makeup of biomolecules and their importance in the structure and function of the cell; functions of organelles, cellular processing, including respiration, photosynthesis, mitosis, meiosis, transcription/translation, and fundamental biological concepts in classical and molecular genetics, and molecular biology; classification, life cycles, physiology, anatomy and development of animals, plants, fungi, protista and prokaryotes.","Explain the core concepts of evolution and ecology."]'::jsonb),
  ('42381', '["Describe the historical and contemporary contexts of social and human service work.","Evaluate client needs from a biopsychosocial perspective."]'::jsonb),
  ('42838', '["Apply appropriate physical principles and use appropriate mathematical techniques to analyze a given real world physical problem.","Use algebra, trigonometry, and calculus to set up mathematical descriptions of physical systems and to calculate measurable quantities that provide an understanding of the physical environment in terms of the concepts listed in the program content.","Demonstrate basic experimental knowledge including experimental design, data analysis including error analysis, and interpretation of laboratory results."]'::jsonb),
  ('43006', '["Use speaking and listening skills to resolve conflict and get their messages across as intended in interpersonal, small group, and organizational dynamics.","Deliver presentations that are clear in content, structure, and delivery.","Research and analyze the influence and impact of mass media and culture on society."]'::jsonb),
  ('43827', '["Evaluate and apply toolsets for virtual production specializations.","Create a portfolio demonstrating knowledge of real-time production.","Demonstrate enhanced collaborative skills and the ability to engage in effective teamwork in a production environment."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Berkeley City College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_berkeley_city_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 20
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 20 restored')::int::text::json end as returned;

-- Compton College: 12 rows.
with v(control_number, after) as (values
  ('37321', '["Apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Identify different digital and analog sensor technologies.","Follow and build robotic devices and components in accordance with industry standard schematics and diagrams.","Solving Engineering Problems: students will apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Digital and Analog Sensor Technologies: Upon completion of the courses in this discipline, the student will be able to identify different digital and analog sensor technology.","Industry Standards: Upon completion of the courses in this discipline, the student will be able to follow and build robotic devices and components in accordance with industry standard schematics and diagrams."]'::jsonb),
  ('37322', '["Integrated Understanding of Children’s Needs: Students integrate an understanding of the needs, characteristics and multiple influences on the development of children ranging from birth to adolescence as related to high quality care and education","Designing Environments for Children: Students design, implement and evaluate environments and activities that support positive developmental play and learning outcomes for all children.","Effective Guidance and Assessment: Students apply effective observation, assessment, guidance and interaction strategies that support all children’s social and emotional development"]'::jsonb),
  ('37335', '["Apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Identify different digital and analog sensor technologies.","Follow and build robotic devices and components in accordance with industry standard schematics and diagrams.","Solving Engineering Problems: students will apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Digital and Analog Sensor Technologies: Upon completion of the courses in this discipline, the student will be able to identify different digital and analog sensor technology.","Industry Standards: Upon completion of the courses in this discipline, the student will be able to follow and build robotic devices and components in accordance with industry standard schematics and diagrams."]'::jsonb),
  ('37360', '["The Fourth Amendment: Recognize unlawful behavior and take appropriate enforcement action properly utilizing probable cause as required in the fourth amendment of the U.S. Constitution.","The Criminal Justice Reports: Properly document a criminal investigation, crime analysis report, intelligence report, or other criminal justice documentation. The report will include the correct elements of the incident involved, will include the relevant facts, be accurate and complete and will be grammatically correct.","Interpreting Criminal Profiles and Identifying Criminal Behaviors: After being provided a hypothetical crime scenario will be able to recognize and interpret as suspicious or criminal behavior based on facts presented in the scenario.","Certificates, Graduation, and Transfer Students: Successfully earn a certificate/graduate/transfer to four-year universities and will successfully compete for jobs in which they can apply legal, investigative, and communicative skills acquired in the administration of justice program.","The Criminal Justice System: Explain what the criminal justice system is, what role it performs in society and how its components interact with one another in achieving its goals."]'::jsonb),
  ('37361', '["Success in the Welding Industry: Demonstrate knowledge of the skills needed for success in the welding industry.","Acquire and use specific safety knowledge and skills relating to welding discipline and will be able to apply those skills to specific job requirements.","Successfully earn a certificate/graduate/transfer to four-year universities and will successfully compete for jobs in which they can apply their knowledge and communicative skills acquired in welding program."]'::jsonb),
  ('37367', '["Given an in-class exam, based on readings, classroom discussions and demonstrations, take a Pass/No Pass practice exam, or an official ASE Certification Test exam with a grade equivalent of \"pass.\"","Develop knowledge and skills for job entry positions in the automotive field.","Working in the field, will develop updated knowledge and skills in the automotive field."]'::jsonb),
  ('37369', '["Given an in-class exam, based on readings, classroom discussions and demonstrations, take a Pass/No Pass practice exam, or an official ASE Certification Test exam with a grade equivalent of \"pass.\"","Develop knowledge and skills for job entry positions in the automotive field.","Working in the field, will develop updated knowledge and skills in the automotive field."]'::jsonb),
  ('37378', '["Pass at least one ASE certification test or practice test in Auto Collision Repair (B2, B3, B4, B5 or B6).","Pass the official I-CAR MIG welding qualification test or ECC imitation. Welds include butt weld, lap weld, and plug weld in flat and vertical positions.","Examine a damaged vehicle and create an informal written estimate of the parts, tools, materials, and time needed to repair the vehicle."]'::jsonb),
  ('37379', '["Apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Identify different digital and analog sensor technologies.","Follow and build robotic devices and components in accordance with industry standard schematics and diagrams.","Solving Engineering Problems: students will apply principles from mathematics, physics, and chemistry to solve applied problems in engineering.","Digital and Analog Sensor Technologies: Upon completion of the courses in this discipline, the student will be able to identify different digital and analog sensor technology.","Industry Standards: Upon completion of the courses in this discipline, the student will be able to follow and build robotic devices and components in accordance with industry standard schematics and diagrams."]'::jsonb),
  ('38547', '["Adhere to standards of professional practice, is accountable for his/her actions and behaviors, and practice nursing within legal, ethical, and regulatory frameworks.","Communicate effectively, accurately, and in a timely manner with patients, significant others, and members of the health care team.","Utilize the nursing process to provide patient centered nursing care, integrating evidence-based practice to address the unmet basic needs for a diverse population of patients in a variety of health care settings.","Implement health education to promote and facilitate informed decision making, achieve positive outcomes, and support self-care activities.","Utilize teamwork and collaboration while providing quality care to individuals and families.","Manage care of the patient by demonstrating effective use of human, physical, financial, and technological resources.","Demonstrate the ability to recognize potential threats to patient safety from both system ineffectiveness and individual performance and appropriately intervene."]'::jsonb),
  ('38548', '["Adhere to standards of professional practice, is accountable for his/her actions and behaviors, and practice nursing within legal, ethical, and regulatory frameworks.","Communicate effectively, accurately, and in a timely manner with patients, significant others, and members of the health care team.","Utilize the nursing process to provide patient centered nursing care, integrating evidence-based practice to address the unmet basic needs for a diverse population of patients in a variety of health care settings.","Implement health education to promote and facilitate informed decision making, achieve positive outcomes, and support self-care activities.","Utilize teamwork and collaboration while providing quality care to individuals and families.","Manage care of the patient by demonstrating effective use of human, physical, financial, and technological resources.","Demonstrate the ability to recognize potential threats to patient safety from both system ineffectiveness and individual performance and appropriately intervene."]'::jsonb),
  ('41599', '["Write letters given visual or aural input.","Produce phonetic sounds orally for individual letters.","Write numerals and their corresponding English words.","Respond appropriately to directions and commands given in class.","Use phrases appropriately to convey and obtain basic information in the classroom.","Identify pictures of basic vocabulary with spoken words.","Arrange letters to form familiar vocabulary acquisition with regularity.","Write simple sentences using the verb “to be” about personal information or pictures.","Complete cloze activities with correct vocabulary.","Use correct word order to write simple sentences.","Place days of the week in the correct order.","Match vocabulary words to their corresponding pictures.","Write sentences with the verb “to be” using correct subject-verb agreement.","Respond to high-frequency commands and social expressions and attempt to reproduce what is heard.","Sustain a brief 3 to 5-minute conversation on a familiar topic using simple questions and respond accurately with yes or no answers, single words, and short phrases.","Ask and respond to simple questions and requests related to personal information and needs.","Identify basic information from charts and use prepositions of time to describe or organize temporal information.","Accurately produce statements using simple present, simple past, and present continuous verb tenses in conversation.","Accurately formulate yes or no questions, wh-questions, and affirmative and negative statements in speaking and writing.","Identify nouns in speaking and in writing using determiners and pronouns.","Write simple and compound sentences using coordinating conjunctions.","Match phonological sounds to letters and clusters of letters in verb tenses and produce proper question intonation.","Read and complete simple forms and personal information.","Make statements related to basic daily needs, preferences, and familiar activities with limited attention to stress and intonation.","Identify the main topic of conversation or short paragraph of a familiar topic.","Some basic texts for key information and define the sequence of a simple narrative passage.","Use predicting or decoding strategies to interpret new words in familiar contexts.","Accurately produce affirmative and negative statements in writing.","Compose a short paragraph of related sentences including compound sentences.","Accurately use future tense, verbs followed by gerunds and infinitives, modals, frequency adverbs, quantifiers, and comparatives and superlatives in speaking and writing.","Respond appropriately to oral instructions in academic and workplace settings."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Compton College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_compton_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 12
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 12 restored')::int::text::json end as returned;

-- Cerritos College: 1 rows.
with v(control_number, after) as (values
  ('02239', '["Engage in nursing practice that is patient-centered and culturally appropriate for individuals, families, and communities.","Integrate principles of quality improvement and safety into nursing practice within healthcare organizations and systems.","Utilize evidence-based practice in providing nursing care to patients across the lifespan.","Demonstrate leadership and professional behaviors that influence individuals and groups in the delivery of nursing care.","Communicate effectively and collaboratively with the interprofessional team, patient, family, and community in the delivery of nursing care.","Utilize technologies for the management of information in the delivery of patient care."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Cerritos College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_cerritos_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Skyline College: 10 rows.
with v(control_number, after) as (values
  ('10525', '["Successfully pass 3 out of 8 Automotive Service Excellence Education Foundation (ASEEF) exams.","Apply theories, principles, and concepts to address skills learned that would apply to the ASEEF Certified areas of the Automotive Technology Program.","Exhibit strong and effective written and oral communication skills.","Exhibit strong electrical and mechanical analytical diagnostic skills.","Recognize the importance of and practice ethical behavior in a professional work setting, both within the workforce and within the community.","Successfully complete 100% of P-1 ASEEF specific tasks.","Successfully complete 95% of the P-2 ASEEF specific tasks.","Successfully complete 65% of the P-3 ASEEF specific tasks."]'::jsonb),
  ('18608', '["Analyze and evaluate artistic and cultural creations as a reflection of certain socio-cultural periods.","Demonstrate effective communication through written and oral forms, and through other forms as appropriate."]'::jsonb),
  ('18609', '["Apply scientific concepts and principles to explain physical processes in the world.","Demonstrate effective communication through written and oral forms, and through other forms as appropriate."]'::jsonb),
  ('18611', '["Explain the major concepts, fundamental principles and basic theories of at least one area of science.","Evaluate proposed solutions to contemporary social issues requiring scientific literacy."]'::jsonb),
  ('18612', '["Analyze and evaluate artistic and cultural creations as a reflection of certain socio-cultural periods.","Demonstrate effective communication through written and oral forms, and through other forms as appropriate."]'::jsonb),
  ('18613', '["Apply scientific concepts and principles to explain physical processes in the world.","Demonstrate effective communication through written and oral forms, and through other forms as appropriate."]'::jsonb),
  ('18615', '["Explain the major concepts, fundamental principles and basic theories of at least one area of science.","Evaluate proposed solutions to contemporary social issues requiring scientific literacy."]'::jsonb),
  ('18682', '["Contrast the human systems and institutions used by different cultures to organize people in individual and group settings.","Analyze contemporary ethical or social problems from the perspective of the social or behavioral sciences."]'::jsonb),
  ('18683', '["Contrast the human systems and institutions used by different cultures to organize people in individual and group settings.","Analyze contemporary ethical or social problems from the perspective of the social or behavioral sciences."]'::jsonb),
  ('18827', '["Explain how to maintain physical and mental health by drawing from theoretical and practical knowledge pertaining to the health sciences, kinesiology, and psychology.","Apply, through participation in a range of physical activity, principles of personal, intellectual, social and emotional development."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Skyline College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_skyline_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 10
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 10 restored')::int::text::json end as returned;

-- College of the Desert: 10 rows.
with v(control_number, after) as (values
  ('24286', '["English language learners will be able to orally communicate with others in basic social, family, community, and work situations.","English language learners will be able to apply basic reading and writing skills to be active members of the community and/or work place."]'::jsonb),
  ('31154', '["Students will effectively interpret musical theatre scripts and songs.","Students will integrate interdisciplinary performance skills required for success in the musical theatre field."]'::jsonb),
  ('35372', '["Apply knowledge of mathematics and scientific principles to engineering problems.","Apply critical thinking skills in evaluating information, solving problems and making decisions.","Analyze and interpret data.","Collaborate with peers on diverse, multi-disciplinary teams.","Research and evaluate information from a variety of sources including the Internet.","Demonstrate professional and ethical behavior and responsibility.","Communicate effectively with written, oral, and visual means.","Recognize the need for and an ability to engage in life-long learning."]'::jsonb),
  ('36131', '["Be qualified for jobs as agriculture bookkeeper, marketing assistant, and farm and ranch manager assistant.","Demonstrate proficiency in office and computer skills in day-today agriculture business."]'::jsonb),
  ('36138', '["Demonstrate a basic understanding of business in today’s society.","Recognize attributes necessary for personal success in today’s business environment."]'::jsonb),
  ('37209', '["Fulfill the requirements for an entry-level position in renewable and sustainable energy industries related to building and construction.","Apply critical thinking skills to execute daily duties in industry workplaces related to renewable and sustainable energy employment.","Display the skills and aptitude necessary to pass industry credential and certification exams in the renewable and sustainable energy fields.","Exhibit effective written, oral communication, and interpersonal skills necessary to effectively interact within the many trades related to the renewable and sustainable energy fields."]'::jsonb),
  ('38981', '["Student will demonstrate proper welding techniques using SMAW, GMAW and GTAW welding equipment in all four positions.","Student will demonstrate fabrication techniques including measuring, bending, cutting, and fitting."]'::jsonb),
  ('39166', '["Fulfill the requirements for an entry-level position in their field.","Apply critical thinking skills to execute daily duties in their area of employment."]'::jsonb),
  ('39170', '["Fulfill the requirements for an entry-level position in their field.","Apply critical thinking skills to execute daily duties in their area of employment."]'::jsonb),
  ('40129', '["Estimate costs for a volume production or catering event and prepare a professional client summary.","Demonstrate safe production, service and reuse of volume foods.","Demonstrate the ability to prepare and plate or prepare and set up a buffest table service to meet volume production cooking requirements."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'College of the Desert' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_college_of_the_desert_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 10
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 10 restored')::int::text::json end as returned;

-- American River College: 9 rows.
with v(control_number, after) as (values
  ('04536', '["demonstrate safe working practices in a field construction environment.","demonstrate proper selection, use, care, preparation, and handling of the carpenter''s tools of the trade.","analyze, interpret, and apply national building codes relating to carpentry.","analyze and interpret residential and commercial construction blueprints.","evaluate, layout, and construct various systems such as floor, wall, roof, and concrete form.","evaluate and layout a building site using architectural drawings.","calculate elevations by using an engineer''s rod and various leveling devices.","estimate and order material for construction projects.","identify and select appropriate materials for each phase of construction.","develop interpersonal skills with customers, co-workers, and different trades-workers.","plan projects with given information such as blueprints, specifications, and contract documents."]'::jsonb),
  ('12154', '["demonstrate safe working practices in a field construction environment.","analyze and interpret blueprints.","interpret and apply welding codes.","demonstrate proper selection, use, care, preparation, and handling of fiber lines, steel cables, wire ropes, chains, slings, cranes, ladders, scaffolds, and helicopter rigging.","define, identify, interpret, and analyze Uniform Building Codes (UBC), classifications, plans, schedules, charts, and specifications commonly used in the ironworker trade.","describe and apply reinforcing techniques and principles to concrete structures using steel, bar supports, bar splicing, and welding.","perform proper structural steel erection on bridges, overpasses, and large buildings.","weld various ferrous metals using common welding processes and safety guidelines.","set cable tensions and pre-stress reinforcing steel to industry standards."]'::jsonb),
  ('12377', '["identify, formulate, and solve applied problems (using calculus and linear algebra) in verbal, numeric, graphical, and symbolic form related to science, economics, or business.","recognize and construct valid arguments using deductive and inductive reasoning skills.","define and utilize terminology of mathematics with emphasis in calculus, linear algebra, and either statistics, logic, or problem solving.","calculate derivatives and integrals using a variety of defined rules and strategies of calculus, algebraic properties and trigonometric identities."]'::jsonb),
  ('14477', '["analyze the influence of family, community, and culture on the child''s development and identify ways to respond to the diversity of cultures represented in an early childhood education setting.","plan and implement a developmentally appropriate, anti-bias, and culturally supportive classroom environment that supports children''s learning through play, exploration, and problem-solving.","build on systematic observations of children''s behavior and the classroom environment to design, implement, and evaluate developmentally appropriate, anti-bias, and culturally supportive learning activities for young children.","describe and apply positive guidance and conflict-resolution strategies that teach children self-discipline and effective, respectful social skills within a diverse group of peers.","analyze how one''s own racial and cultural background, societal beliefs, and values impact their work with children and families.","advocate for and promote culturally supportive, anti-bias education in the early childhood education community.","identify and examine specific values, beliefs, and experiences of diverse populations by race, ethnicity, socioeconomic status, gender identity, sexual orientation, developmental ability, and age.","identify the cognitive and emotional aspects of institutional discrimination and individual prejudice."]'::jsonb),
  ('20119', '["diagnose and repair automotive major automotive components.","describe the relationship between automotive components.","complete service and repair tasks to industry time and quality standards.","follow Federal Environmental Protection Agency (EPA) guidelines for handling and use of hazardous material found in an automotive shop.","demonstrate safe work practices in the auto shop."]'::jsonb),
  ('20129', '["use clinical reasoning and knowledge based on the nursing program of study, evidence based practice outcomes, and research based policies and procedures as the basis for decision-making and delivery of comprehensive, safe, patient centered care.","use information and technology to communicate, manage knowledge, and mitigate error.","participate in quality improvement activities to measure patient outcomes, identify hazards and errors, and to improve care.","coordinate, collaborate, and communicate with diverse patients, families, and the interdisciplinary healthcare team to plan, deliver, and evaluate care that promotes quality of life.","demonstrate delegation, management, and leadership skills that integrate systems thinking, communication, and change processes.","demonstrate behavior that reflects the values of the nursing profession including self-awareness, a spirit of inquiry, leadership, ethical comportment, effective communication, clinical judgment and competence, and mentorship.","adhere to standards of practice within legal, ethical, and regulatory frameworks of the professional nurse."]'::jsonb),
  ('20130', '["synthesize pre-arrival information and initial assessment findings to classify patient acuity.","utilize support personnel and equipment to maximize scene and patient management.","diagnose patient conditions using auditory, tactile and visual senses.","correlate signs and symptoms of common diseases to emergency patients and their primary complaint.","formulate competent treatment plans for medical or trauma patients.","report assessment findings, diagnosis, and treatment plans to appropriate health professionals.","develop and implement strategies to strengthen personal empathy and sympathy for prehospital patients.","apply ethical practices during all phases of an emergency medical response.","demonstrate advanced life support skills competency as set by the National Registry of Emergency Medical Technicians.","assess scene and personal safety before, during, and after each emergency response.","compose accurate, timely and specific patient care reports in accordance with local, regional, and state documentation standards."]'::jsonb),
  ('40579', '["demonstrate proper wiring of motor control systems.","define principles of basic AC and DC motor theory.","apply National Electrical Manufacturers Association (NEMA) standards for sizing motor starters and controllers.","develop a basic programmable logic controller (PLC) program to control a motor control process."]'::jsonb),
  ('41508', '["explain the basic tools and tasks pertaining to the elevator trade.","exhibit the basic skills needed to conduct themselves in a professional matter, in order to be a successful elevator apprentice.","express knowledge in basic mathematics, measurement, print reading, and safety pertaining to the elevator industry.","employ construction safety standards prescribed by OSHA and apply safe working practices and procedures relevant to elevator work.","plan how to build and install essential elevator hoistway, pit, and machine room structures.","solve mathematical and algebraic equations that pertain to voltage, current, and resistance in electrical theory (Ohm’s Law).","interpret the electrical inductance of transformers and the functions of step-down and step-up transformers.","demonstrate how to install and maintain passenger and freight doors, entrances, and operators.","diagnose hydraulic controllers.","evaluate how capacitors and capacitance, inductors and inductance, and diodes pertain to the elevator industry.","diagnose digital and analog control systems."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'American River College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_american_river_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 9
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 9 restored')::int::text::json end as returned;

-- Porterville College: 8 rows.
with v(control_number, after) as (values
  ('30357', '["Provide safe, quality, evidence-based, patient-centered nursing care to diverse patients across the lifespan in a variety of healthcare settings.","Exercise clinical judgment to make increasingly complex patient-centered care decisions.","Participate in quality improvement processes to improve patient care outcomes.","Participate in teamwork and collaboration with members of the interprofessional team, the patient, and the patient’s support persons.","Use information management systems and patient care technology to communicate, manage knowledge, mitigate error, and support decision-making.","Incorporate leadership, management, legal, and ethical principles to guide practice as a Registered Nurse.","Promote a culture of caring in all healthcare environments."]'::jsonb),
  ('31127', '["Critically analyze and evaluate primary sources","Evaluate competing interpretations and multiple narratives of the past","Conduct historical research."]'::jsonb),
  ('35388', '["Identify the procedures involved in the justice system from arrest to release","Identify the importance of the inter-cooperation of all three parts of the criminal justice system.","Demonstrate an understanding of the principles of fire development, cause, and prevention."]'::jsonb),
  ('38309', '["Apply the scientific method by proposing hypotheses based on observations, testing hypotheses, and analysis of experimental data to develop a conclusion.","Evaluate results from laboratory activities and scientific research.","Use scientific terminology appropriately.","Describe biological processes, levels of organization, inheritance, evolution, and ecological relationships."]'::jsonb),
  ('43487', '["Construct and deliver a presentation with communicative competence and confidence","demonstrate the dynamics of effective communication in a variety of settings and contexts."]'::jsonb),
  ('44092', '["Assemble a complete electric vehicle from scratch, incorporating all essential components, including the battery, motor controller, motor, pedal, screen, and other necessary elements","execute the ability to build a wire harness using provided wiring diagrams, ensuring accurate connections, and adhering to quality control and safety standards","integrate all vehicle components into a final assembly, perform system testing and verification, and conduct safety checks to ensure the system’s proper operation","effectively diagnose and troubleshoot anomalies introduced by the instructor, applying in-depth issue diagnosis and troubleshooting techniques","identify and repair or replace faulty components to restore the system to working order, documenting the repairs and solutions as part of the troubleshooting process","perform final system verification and testing, document the results, and certify the completed system for functionality and safety."]'::jsonb),
  ('45313', '["evaluate theories, concepts, developmental processes, and empirical approaches in the scientific study of child and adolescent development from diverse perspectives across the domains of physical, cognitive, language, emotional& social development","develop evidence-based strategies for children and families relevant to a culturally pluralistic and linguistically diverse society","analyze biological, psychological and environmental influences used to study child and adolescent development."]'::jsonb),
  ('45544', '["Identify and describe major local, regional and global environmental issues; using the scientific method to analyze and interpret quantitative data and visual representations of data to identify and evaluate potential solutions to major environmental issues","identify and evaluate relationships between human actions and environmental issues","evaluate the impacts of the relationships between environmental issues and human populations."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Porterville College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_porterville_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 8
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 8 restored')::int::text::json end as returned;

-- San Diego Mesa College: 7 rows.
with v(control_number, after) as (values
  ('05348', '["Apply all required health care documentation policies and procedures that ensure the highest quality of healthcare delivery.","Utilize the evolving information technology in the completion of health information management processes.","Ensure compliance with all payment systems, such as Medicare, Medicaid, managed care and other sources of reimbursement.","Produce data required for healthcare quality improvement, utilization management, risk management and other related activities.","Protect the privacy, confidentiality, and security of health information as well as promote legal and ethical standards of practice for health information professionals."]'::jsonb),
  ('09414', '["Communication: Students will have the ability to demonstrate effective communication and critical thinking through oral presentations and written work","Technological Awareness: Students will have the ability to use current technology such as computers, peripherals, and software or sewing equipment pertinent to fashion design or merchandising","Global Awareness: Students will have the ability to compare and contrast how various cultures and countries interrelate in the global fashion community","Industry Preparedness: Students will achieve a set of skills that keeps them current and allows them to secure employment in the Fashion industry"]'::jsonb),
  ('09423', '["Critical Thinking: Think critically in reading about topics in Geography, thereby identifying problems, theses, arguments, evidence and conclusions.","Communication: Write or speak about topics in Geography, thereby addressing problems, formulating theses, making arguments, analyzing and weighing evidence, and deriving conclusions.","Personal Actions and Civic Responsibility: Demonstrate an ability to understand one’s role in society, take responsibility for one’s own actions, and make ethical decisions in complex situations.","Global Awareness: Articulate similarities and contrasts among cultures, times, and environments, demonstrating an understanding of cultural pluralism.","Technological Awareness: Demonstrate an ability to understand applications and implications of technology and to use technology in ways appropriate to the situation. This outcome includes information competency skills."]'::jsonb),
  ('19626', '["Communication: Students will have the ability to demonstrate effective communication and critical thinking through oral presentations and written work","Technological Awareness: Students will have the ability to use current technology such as computers, peripherals, and software or sewing equipment pertinent to fashion design or merchandising","Global Awareness: Students will have the ability to compare and contrast how various cultures and countries interrelate in the global fashion community","Industry Preparedness: Students will achieve a set of skills that keeps them current and allows them to secure employment in the Fashion industry"]'::jsonb),
  ('19627', '["Communication: Students will have the ability to demonstrate effective communication and critical thinking through oral presentations and written work","Technological Awareness: Students will have the ability to use current technology such as computers, peripherals, and software or sewing equipment pertinent to fashion design or merchandising","Global Awareness: Students will have the ability to compare and contrast how various cultures and countries interrelate in the global fashion community","Industry Preparedness: Students will achieve a set of skills that keeps them current and allows them to secure employment in the Fashion industry"]'::jsonb),
  ('19629', '["Communication: Students will have the ability to demonstrate effective communication and critical thinking through oral presentations and written work","Technological Awareness: Students will have the ability to use current technology such as computers, peripherals, and software or sewing equipment pertinent to fashion design or merchandising","Global Awareness: Students will have the ability to compare and contrast how various cultures and countries interrelate in the global fashion community","Industry Preparedness: Students will achieve a set of skills that keeps them current and allows them to secure employment in the Fashion industry"]'::jsonb),
  ('22311', '["Think critically in a problem/process based curriculum that requires the identification and assembly of appropriate data(input); application of appropriate tools and techniques to the assembled data to produce creative and individual outputs (solutions) to a variety of construction-industry related problems within appropriate ethical, legal (including environmental and worker safety), technological, financial, and time constraints.","Write about, speak about, and/or graphically articulate proposed solutions to a variety of construction and construction management related problems and be able to defend the process(es) utilized to create these solutions to faculty, visiting critics, clients, and fellow students.","Demonstrate a sense of self-awareness and interpersonal skills while participating in team projects, role-playing, and the exploration of common workplace scenarios.","Demonstrate knowledge of global issues and an awareness of local, state, national, and international issues and efforts related to construction activities both past and present that include global warming, environmental stewardship, sustainability, embracing diversity, access and affordable and healthy housing for an increasing world population."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'San Diego Mesa College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_san_diego_mesa_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 7
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 7 restored')::int::text::json end as returned;

-- College of the Canyons: 4 rows.
with v(control_number, after) as (values
  ('10298', '["Students will be able to demonstrate proficiency in the core skills and knowledge required to use popular office applications to develop professional documents for organizations and businesses."]'::jsonb),
  ('16962', '["Students will be able to demonstrate proficiency in the core skills and knowledge required for employment in the automotive industry."]'::jsonb),
  ('40224', '["Students will be able to communicate in English at the high-intermediate level in formal and informal college situations."]'::jsonb),
  ('43388', '["Students will be able to create, write, and deliver effective workplace presentations, Public Relations plans, and press kit materials."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'College of the Canyons' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_college_of_the_canyons_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 4
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 4 restored')::int::text::json end as returned;

-- Las Positas College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Las Positas College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_las_positas_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Pasadena City College: 5 rows.
with v(control_number, after) as (values
  ('33140', '["Evaluate and summarize the narration of low beginning level audio materials.","Communicate orally about topics relating to the classroom, daily life, and the workplace at a low beginning level of proficiency.","Utilize appropriate comprehension strategies to understand and describe simple reading passages containing low beginning level vocabulary.","Write simple sentences and other texts integrating low beginning level grammar, vocabulary, mechanics and sentence structures."]'::jsonb),
  ('33141', '["Evaluate and summarize the narration of high beginning level audio materials containing authentic speech in English.","Communicate orally at a high beginning level of proficiency in speaking and pronunciation.","Assess and utilize appropriate strategies to interpret high beginning level vocabulary and reading passages.","Write academic, workplace and life skills texts integrating high beginning level grammar and sentence structures."]'::jsonb),
  ('33142', '["Evaluate and summarize the narration of low intermediate level audio materials containing authentic speech in English.","Communicate orally at a low intermediate level of proficiency in speaking and pronunciation.","Assess and utilize appropriate strategies to interpret low intermediate level vocabulary and reading passages.","Write academic, workplace and life skills texts integrating low intermediate level grammar and sentence structures."]'::jsonb),
  ('33143', '["Evaluate and summarize the narration of high intermediate level audio materials containing authentic speech in English.","Communicate orally at a high intermediate level of speaking proficiency with accurate pronunciation.","Assess and utilize appropriate strategies to interpret high intermediate level vocabulary and reading passages.","Write academic and life skills texts integrating high intermediate level grammar and sentence structures."]'::jsonb),
  ('33144', '["Evaluate and summarize the narration of advanced level audio materials containing authentic speech in English.","Communicate orally at an advanced level of proficiency in speaking and pronunciation.","Assess and utilize appropriate strategies to interpret advanced level vocabulary and reading passages.","Write academic and life skills texts integrating advanced level grammar and sentence structures."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Pasadena City College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_pasadena_city_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 5
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 5 restored')::int::text::json end as returned;

-- Chabot College: 5 rows.
with v(control_number, after) as (values
  ('31250', '["Apply ethical standards and professional behaviors that demonstrate understanding of the needs, the characteristics and multiple influences on the development of children birth to age eight as related to high quality care and education of young children.","Design, implement, and evaluate environments and activities that support positive, developmental play, and learning outcomes for all children."]'::jsonb),
  ('32061', '["Recognize and evaluate the importance of physical activity in leading a healthy, functional lifestyle and in creating or increasing a sense of well-being","Exhibit interpersonal communication, cooperative relationships and social interaction within diverse and dynamic environments","Analyze the discipline of kinesiology to apply appropriate scientific and quantitative conclusions to physical activity","Demonstrate and improve fitness components along with alignment, body positioning, special awareness, or rhythm while performing exercise movements","Demonstrate professional and ethical decision-making and civic responsibility when applying knowledge of kinesiology"]'::jsonb),
  ('38439', '["connect observed behaviors of children birth to 36 months to developmental concepts and theories in all developmental domains and analyze the multiple contextual influences on infant and toddler development including diverse family practices and environment;","analyze the multiple contextual influences on infant and toddler development including diverse family practices and environment, including strategies to promote healthy relationships in the care and education of infants and toddlers and to create safe and healthy environments which meet licensing requirements and are responsive to the needs of individual infants and toddlers."]'::jsonb),
  ('43546', '["Support a safe and healthy work environment through analysis of the environment and application of safe policies and practices.","Demonstrate the skills to follow plans and blueprints, perform relevant calculations, and effectively use the tools and techniques to install, test, and maintain plumbing/pipefitting systems in accordance with industry practice, workmanship standards, and regulations.","Describe the plumbing/pipefitting systems, planning, economics, and industry conventions relevant to the work of a pipefitter."]'::jsonb),
  ('45650', '["Apply logic, reasoning, and problem solving.","Develop effective speaking and writing skills.","Develop creative and innovative abilities."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Chabot College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_chabot_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 5
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 5 restored')::int::text::json end as returned;

-- Folsom Lake College: 5 rows.
with v(control_number, after) as (values
  ('15382', '["analyze poetry, drama, and prose (fiction and non-fiction) based on a knowledge of the fundamental elements of literature.","identify and distinguish major literary developments in British and American literature, identifying key authors and their major works, and recognize their historical, cultural, and literary significance.","assess relevant opposing views and respond critically to the arguments of others.","synthesize relevant material to compose academic essays that support insightful thesis statements with appropriate evidence and that develop arguments with analysis and relevant external sources, all with a concern for audience.","evaluate and integrate print and electronic sources in their essays, applying current MLA standards of documentation."]'::jsonb),
  ('18936', '["evaluate how societies and social subgroups operate (Social and Behavioral Sciences)."]'::jsonb),
  ('37340', '["communicate complex ideas clearly and persuasively in written and oral forms.","demonstrate knowledge and understanding of public policy.","evaluate arguments using evidence-based reasoning.","demonstrate high - level critical thinking and analytical skills."]'::jsonb),
  ('45247', '["analyze the broad areas of human knowledge that contribute to purposeful and meaningful lives.","incorporate argumentative reasoning and logic involved in the process of advanced problem-solving in an academic setting.","investigate advanced methods of inquiry and analysis employed in a variety of disciplines.","justify personal accomplishments as a highly motivated, self-directed individual in an advanced academic setting.","demonstrate cultural competence in a diverse academic setting."]'::jsonb),
  ('45328', '["develop a reasoned solution to a problem.","explain the values of a culture as expressed through its art or language.","evaluate the methods of inquiry and evidence used in the behavioral and social sciences.","evaluate new and accepted ideas about the natural universe using testable methodology."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Folsom Lake College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_folsom_lake_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 5
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 5 restored')::int::text::json end as returned;

-- Gavilan College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Gavilan College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_gavilan_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Lassen College: 5 rows.
with v(control_number, after) as (values
  ('18753', '["Demonstrate an understanding of human beings, their actions and interactions, decision-making processes, communication strategies, and the methods of scientific inquiry.","Analyze patterns of social problems, which are based on ethnic and cultural differences in the United States.","Analyze the influence of culture, family, society, and environment on an individual’s development.","Examine human diversity in relation to psychological theory."]'::jsonb),
  ('18754', '["Demonstrate an understanding of human beings, their actions and interactions, decision-making processes, communication strategies, and the methods of scientific inquiry.","Analyze patterns of social problems, which are based on ethnic and cultural differences in the United States.","Analyze the influence of culture, family, society, and environment on an individual’s development.","Examine human diversity in relation to psychological theory."]'::jsonb),
  ('19321', '["Develop and apply techniques and strategies for development of personal physical fitness.","Think critically and apply logic to situational game play through intercollegiate athletics.","Cooperate with others in a collaborative environment for accomplishment of personal fitness and/or team goals.","Implement a healthy lifestyle/physical fitness plan to enhance physical health and fitness.","Analyze trends and problems in physical education through historical comparisons; draw conclusions relevant to today’s population and society.","Demonstrate mastery of a variety of skills and techniques specific to sport and fitness.","Demonstrate an understanding of the basic methodologies of science."]'::jsonb),
  ('31379', '["Explain four transitions that the United States has undergone from colonization to the present. Examples may include but are not limited to: the colonial period to the revolutionary period; launching a new government to the growth of a union; the civil war to reconstruction; the U.S. industrial revolution to the U.S. as a world power; WWI and WWII; or WWII to the age of affluence.","Analyze the American political system including the reasons behind the separation of power and the constant struggle between the executive, legislative, and judicial branches of government.","Given a current historical topic, demonstrate the ability to conduct research using traditional and technological skills to write an organized, factually correct, well-documented paper.","Develop an appropriate and factually correct theme on a specific topic comparing and contrasting works, events or values of two eras or cultures of Western Civilization.","Given an era in time, explain the differences between the ideas and cultural values of Western and non-Western societies."]'::jsonb),
  ('42798', '["The graduate will integrate physiological and psychosocial concepts, along with clinical judgment to apply nursing process and provide quality, safe, patient centered care.","The graduate will promote and maintain a safe environment by integrating current evidenced based practice, information technology, and skill competency to deliver quality health care.","The graduate will therapeutically communicate and collaborate with culturally diverse patients, families, and the inter-professional health care team to achieve quality patient centered care.","The graduate will demonstrate the knowledge, skills, and attitudes required of the professional nurse, embracing lifelong learning to improve the quality of health care."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Lassen College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_lassen_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 5
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 5 restored')::int::text::json end as returned;

-- Orange Coast College: 3 rows.
with v(control_number, after) as (values
  ('22383', '["The Film & Television program offers a Certificate of Achievement that, when completed, gives the student the basic skills required for entry-level employment in the film, video, television, multi-media and entertainment industries. Courses emphasize producing, directing, camera operation, lighting, sound, editing, visual effects, and storytelling."]'::jsonb),
  ('42109', '["Meets Title 22 minimum licensing requirements for employment as an Infant-Toddler Teacher, and satisfies the specialization unit requirement for the Child Development Permit at the Master Teacher level. If paired with Child Development Lead Teacher certificate holder can be employed as an Infant-toddler Teacher, Lead Preschool Teacher or Mentor Teacher."]'::jsonb),
  ('42118', '["Pathway for future Special Education teachers, and satisfies the specialization unit requirement for the Child Development Permit at the Master Teacher level. In conjunction with core units, the holder can be employed as a Preschool teacher, if paired with Child Development Lead Teacher certificate, holder can be employed as Lead Preschool Teacher or Mentor Teacher."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Orange Coast College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_orange_coast_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 3
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 3 restored')::int::text::json end as returned;

-- Taft College: 3 rows.
with v(control_number, after) as (values
  ('14669', '["Acquire proficiency in current software used in graphic design.","Develop a creative process to imagine, research, explore, and execute design. Analyze design problems and develop solutions in visual communications.","Articulate design choices when presenting design works."]'::jsonb),
  ('30009', '["Employ evidence-based reasoning when analyzing information in the completion of allied health problems in related careers."]'::jsonb),
  ('30015', '["Employ evidence-based reasoning when analyzing information in the completion of non-computational life science problems."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Taft College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_taft_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 3
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 3 restored')::int::text::json end as returned;

-- College of the Siskiyous: 2 rows.
with v(control_number, after) as (values
  ('43283', '["Create a personal toolbox of reference materials and critical thinking strategies to enhance academic success","Reflect on one''s learning processes and challenges","Navigate college resources","Develop an understanding of critical reading strategies in order to sustain the effort required for college level work.","Select and apply appropriate study skills to college coursework.","Evaluate and analyze print and online resources related to the attitudes and behaviors of successful college students.","Analyze personal values and strengths to set meaningful goals for life beyond community college.","Apply planning strategies and campus resources to build a next-step plan.","Develop a toolkit that supports confidence, readiness, and success in future academic and personal goals.","Develop a project that aligns with personal values, goals, and academic or career interests while addressing a campus or community need.","Implement the project using effective communication, collaboration, and problem-solving skills that support success in future academic and professional settings.","Translate project insights into professional and academic materials that articulate strengths, purpose, and planned next steps in your educational and career pathway."]'::jsonb),
  ('46406', '["Apply prompt engineering techniques to effectively use AI tools for a range of professional tasks.","Utilize AI applications to streamline and automate common business and office functions, such as document creation, meeting organization, and task management.","Interpret and analyze data using AI-assisted methods to support decision-making and business insights."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'College of the Siskiyous' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_college_of_the_siskiyous_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 2
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 2 restored')::int::text::json end as returned;

-- Lemoore College: 3 rows.
with v(control_number, after) as (values
  ('19303', '["Students will be able to articulate knowledge about various cultural, literary, humanistic activities, and artistic expression of human beings throughout history.","Students will be able to demonstrate an understanding of the ways in which people, through the ages in different cultures, have responded to themselves and the world around them in artistic and cultural creation.","Students will be able to demonstrate an understanding of aesthetics and be capable of incorporating these concepts when constructing value judgments.","Students will be able to demonstrate an understanding of how historical context has influenced the development of various achievements in western culture, including religion, art, literature, drama, music, architecture and philosophy."]'::jsonb),
  ('19306', '["Student will be able to identify and describe the structures and functions of living organisms.","Student will be able to identify the composition of matter and types of energy.","Student will be able to use mathematics to understand and interpret the world around them.","Student will be able to perform quantitative analysis on sampled data."]'::jsonb),
  ('42593', '["Students will be able to describe the role of information technology professionals in an organization.","Students will be able to demonstrate competency in one of the three information technology concentrations.","Students will be able to apply knowledge of information technology to evaluate current processes and provide meaningful input in a technology-centered team setting."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Lemoore College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_lemoore_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 3
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 3 restored')::int::text::json end as returned;

-- College of the Redwoods: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'College of the Redwoods' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_college_of_the_redwoods_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- East Los Angeles College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'East Los Angeles College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_east_los_angeles_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Chaffey College: 2 rows.
with v(control_number, after) as (values
  ('04789', '["Demonstrate the knowledge and skills to provide safe and effective nursing care.","Identify vital questions, problems or issues and communicate effectively other members of the health care team.","Demonstrate academic skills that prepare them to participate in all domains of society: civically, economically, and politically."]'::jsonb),
  ('20722', '["Demonstrate the knowledge and skills necessary to provide safe and effective nursing care.","Demonstrate the skills needed to pass the NCLEX State Board Examination.","Identify vital questions, problems or issues and communicate effectively with other members of the health care team."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Chaffey College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_chaffey_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 2
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 2 restored')::int::text::json end as returned;

-- Crafton Hills College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Crafton Hills College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_crafton_hills_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Fresno City College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Fresno City College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_fresno_city_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Grossmont College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Grossmont College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_grossmont_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Lake Tahoe Community College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Lake Tahoe Community College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_lake_tahoe_community_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Long Beach City College: 1 rows.
with v(control_number, after) as (values
  ('44848', '["Aesthetic Responsiveness: Value and interpret a range of cultural expression in the arts and humanities to generate useful and original ideas.","Communication Skills: Apply skills to effectively communicate with, and respond to, varied audiences in written, spoken, signed, or artistic forms.","Critical Thinking, Problem Solving, and Information Literacy: Demonstrate critical thinking, problem-solving, and diagnostics skills with an understanding of research, science, information literacy, and/or quantitative reasoning.","Global Awareness: Display critical and ethical engagement in global and local issues with sensitivity to the diversity of individuals, groups, and cultures.","Professional and Personal Skills: Demonstrate the skills required to successfully enter and advance in the workforce, fulfill one’s educational goals, and make lifestyle choices that promote personal well-being."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Long Beach City College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_long_beach_city_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Los Angeles City College: 2 rows.
with v(control_number, after) as (values
  ('24099', '["Identify time phrases demonstrating the correct use of verb tenses and be able to locate parts of speech including nouns, verbs, and adjectives.","Develop content skills related to the world of work; focused on speaking, listening, reading, and writing as practiced in the workforce.","Obtain understanding of the English language related to the citizenship test, appropriate civics objectives, and other life skills situations."]'::jsonb),
  ('44946', '["Select, evaluate, and use information to solve problems, investigate a point of view, support a conclusion, or engage in creative expression.","Use language to effectively convey an idea or set of facts, including the ability to use source material and evidence according to institutional and discipline standards.","Understand and interpret various points of view that emerge from a diverse world of peoples and/or cultures.","Represent complex data in various mathematical forms (e.g., equations, graphs, diagrams, tables, and words) and analyze these data to make judgments and draw appropriate conclusions."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Angeles City College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_angeles_city_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 2
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 2 restored')::int::text::json end as returned;

-- Los Angeles Valley College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Angeles Valley College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_angeles_valley_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Monterey Peninsula College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Monterey Peninsula College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_monterey_peninsula_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Palo Verde College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Palo Verde College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_palo_verde_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- West Los Angeles College: 1 rows.
with v(control_number, after) as (values
  ('44669', '["Apply knowledge, techniques, skills and modern tools of mathematics, applied sciences, and technology to solve broadly-defined systems problems appropriate to the discipline.","Analyze and interpret aeronautical and aircraft technical data","Function effectively as a member as well as a leader on maintenance crews, and multi-disciplinary and diverse teams.","Make professional and ethical decisions.","Apply written, oral, and graphical communication in broadly-defined technical and non-technical environments; and an ability to identify and use appropriate technical literature.","Conduct standard tests, measurements, and experiments and analyze and interpret the results to improve processes.","Research, adapt and display proficiency in the techniques, skills and technology of aircraft maintenance.","Apply knowledge of probability, statistics, and economic analysis and cost control, and other technical sciences and specialties necessary in the field of aircraft maintenance.","Evaluate and organize pertinent knowledge to identify and solve chronic issues."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'West Los Angeles College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_west_los_angeles_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Woodland Community College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Woodland Community College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_woodland_community_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Yuba College: 2 rows.
with v(control_number, after) as (values
  ('07007', '["Create accurate, professional, and appropriate accounting documents and reports for the business entity served.","Assimilate financial data using accounting concepts and methods to understand, analyze, and communicate issues in quantitative terms.","Analyze accounting data/information in addressing and evaluating problems and issues in making informed business decisions.","Demonstrate effective use of technology applicable to the accounting field."]'::jsonb),
  ('07031', '["Demonstrate how to use photography equipment and software.","Effectively communicate using visual and technical language related to photography.","Describe photography’s place in Art History and the Contemporary Art world.","Promote their work in both commercial and fine arts settings."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Yuba College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_yuba_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 2
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 2 restored')::int::text::json end as returned;

-- Barstow Community College: 1 rows.
with v(control_number, after) as (values
  ('39360', '["Design and implement algorithms using pseudocode computer program to solve real world applications.","Demonstrate knowledge of basic concepts in Data Structures; such as linked lists, stacks, queues, and hash tables.","Understand the organizational structure of computer hardware and its relation to computer software."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Barstow Community College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_barstow_community_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Cabrillo College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Cabrillo College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_cabrillo_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- College of Alameda: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'College of Alameda' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_college_of_alameda_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Evergreen Valley College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Evergreen Valley College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_evergreen_valley_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Los Angeles Harbor College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Angeles Harbor College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_angeles_harbor_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Los Angeles Mission College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Angeles Mission College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_angeles_mission_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Los Angeles Southwest College: 1 rows.
with v(control_number, after) as (values
  ('37997', '["Demonstrate basic reading and writing skills to successfully undertake or progress in college level courses","Demonstrate basic math skills to successfully undertake or progress in college level courses","Document their educational goals and develop and utilize an action plan to undertake and progress in an academic or CTE program."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Angeles Southwest College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_angeles_southwest_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- Los Medanos College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Los Medanos College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_los_medanos_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Modesto Junior College: 1 rows.
with v(control_number, after) as (values
  ('06683', '["Competently perform the duties and functions delegated to registered respiratory care practitioners in a proficient and ethical manner.","Demonstrate knowledge and clinical skill in Respiratory Care.","Evaluate habits, interests, and attitudes which promote lifelong learning.","Successfully pass the National Board for Respiratory Care (NBRC) Therapist Multiple Choice Exam (TMC) and Clinical Simulation (CSE) Exam as a Registered Respiratory Therapist (RRT) and be eligible for licensure in the State of California."]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Modesto Junior College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_modesto_junior_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;

-- San Joaquin Delta College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'San Joaquin Delta College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_san_joaquin_delta_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- Solano Community College: 0 rows.
with v(control_number, after) as (values
),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'Solano Community College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_solano_community_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 0
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 0 restored')::int::text::json end as returned;

-- West Valley College: 1 rows.
with v(control_number, after) as (values
  ('35588', '["Analyze and demonstrate the psychological basis, social significance, and impact of communication and media in our society. (Communications & Media)","Demonstrate an ability to think logically and critically in solving problems. (Science & Math)","Demonstrate an understanding of human behavior in relation to human, social, political, and economic institutions. (Social & Behavioral Sciences)","Develop an ability to identify art work from various periods and styles, and recognize the way art can affect or reflect cultural, political and humanistic issues. (Arts & Humanities)","Evaluate and critique past, present, and future issues from a historical, cultural, psychological, and social perspective. (Social & Behavioral Sciences)","Analyze diverse and conflicting points of view and understand the interconnectedness of individuals in society. (Cultural & Global Studies)","Demonstrate an understanding of western and non-western works of philosophical, historical, literary, aesthetic and cultural importance. (Arts & Humanities)","Explain and demonstrate ideas and concepts through verbal and nonverbal expression through written and oral communication. (Communications & Media)","Analyze the experience, scholarship, and accomplishments of the many cultures in our society and in the world. (Cultural & Global Studies)","Analyze how we function effectively and live harmoniously in a pluralistic society. (Cultural & Global Studies)","Demonstrate an understanding of experimental methodology, testing of hypothesis, the power of systematic questioning, and influence of the scientific method in society. (Science & Math)"]'::jsonb)),
r as (
update public.program_requirement_records t
   set record = jsonb_set(t.record, '{program,outcomes}', '[]'::jsonb), checks = t.checks - 'plo_handover'
  from v
 where t.college = 'West Valley College' and t.control_number = v.control_number
   and t.checks->'plo_handover'->>'batch' = 'plo_west_valley_20261227' and t.record->'program'->'outcomes' = v.after
returning t.control_number)
select case when (select count(*) from r) = 1
            then json_build_object('restored', (select json_agg(control_number order by control_number) from r))
            else ('s880 rollback: ' || (select count(*) from r) || ' of 1 restored')::int::text::json end as returned;
