#!/usr/bin/env python3
"""The pairs read one by one for rounds 3 and 4 of kb/_program_outcomes_add.py (S880, the missing pieces run).

A record and a printed set of outcomes meet by control number, or by exact title and award. Where neither says it, a
session read the two side by side on 2026-12-27 and wrote the pair here, with its reason. The builder files each pair
under a flag of its own and a lower confidence (RULES there). Nothing here is a score's guess.

    SETS_OF_THE_PROGRAM   (control number, set name): a set the program's own, though its name does not say so
    VIEW                  slug -> record -> (rule, the title the public eLumen view gives, why)
    TWO_LISTS             records whose set in the view holds two lists in different words
    PAGE                  slug -> record -> (rule, why), for a catalog page two records share
    CATALOG               slug -> record -> (the title the catalog's PDF prints, rule, why)
    CATALOG_LEFT          slug -> record -> the reason the catalog's PDF gives it nothing
    LIVE_LACKS            records the live table holds no row for
    LIVE_ONLY             live rows with no committed record: control number -> title and award
Guard: tests/program_outcomes_add_test.py.
"""
SETS_OF_THE_PROGRAM = {
    # Antelope Valley. Air Conditioning & Refrigeration (20166) prints the sets of the two trades it joins.
    ("35323", "High Intermediate ESL Cert"), ("18019", "Math and Science - Option 1 AA"), ("36538", "Film, TV, Electronic AS-T"),
    ("45885", "Research Fundamentals Skills Certificate"), ("20166", "Air Conditioning Spec Cert"),
    ("20166", "Refrigeration Specialist Cert"),
    # Contra Costa shortens a department's name in its sets.
    ("07603", "BOT: Administrative Assistant"), ("01387", "BOT: General Office"), ("20842", "BOT: General Office - Certificate"),
    ("01400", "Auto Collision Repair Tech - A.S. Degree"), ("20855", "Auto Collision Repair Tech - Certificate"),
    ("07614", "ECHD: Montessori Education Preschool Teacher"), ("20860", "ECHD: Montessori Education Preschool Teacher"),
    ("20864", "Classic/Modern Food Preparation and Restaurant Training - Certificate"),
    ("30249", "ADJUS: Correctional Specialist - Certificate"), ("30250", "ADJUS: Police Records and Services Tech - C.A."),
    ("36230", "Business Information Worker - Certificate of Achievement"),
    ("42741", "PSLOs for Certificate of Achievement in Humanities"),
    ("44411", "ECHD: Associate Teacher Infant and Toddler - Certificate of Achievement"),
    ("44782", "Theatre Arts Transfer PSLOS"),
    # Merced. Three certificates hold one outcome to a set, lettered A to D; Agriculture Education names its three sets
    # by subject.
    ("19503", "Computer & Networking Technology (CT)"), ("20812", "Master Auto Technician (CT)"),
    ("22928", "Child Development: School Age Care Special (CT)"), ("22930", "Child Development: Families in Crisis Spec (CT)"),
    ("22932", "Child Development: Early Intervention Assistant Spec(CT)"), ("38916", "Child Development: Administration in ECE"),
    ("42503", "Paramedic (AS)"), ("42504", "Paramedic (CT)"), ("43466", "College Preparation Skill Certificate of Competency"),
    ("41050", "A"),
    ("43197", "Curriculum"), ("43197", "Philosophy"), ("43197", "Agriculture Awareness"),
    ("44416", "A"), ("44416", "B"), ("44416", "C"), ("44416", "D"), ("44429", "A"), ("44429", "B"), ("44429", "C"), ("44429", "D"),
    ("44431", "A"), ("44431", "B"), ("44431", "C"), ("44431", "D"),
    # Glendale. A set keeps the name its program had before (Digital Character Design is now Animation, Visual Effects,
    # and Game Design), in both of the program's awards, or drops the II of a second certificate.
    ("02612", "Visual Arts: Media Arts A.A. Degree"), ("10412", "Digital Character Design A.S. Degree"),
    ("21304", "Digital Character Design Certificate"), ("33911", "Medical Coding Assistant A.S. Degree"),
    ("33934", "Medical Coding Assistant Certificate"), ("24381", "Dental Front Office Clerk (Cert)"),
    ("24274", "HSE Preparation (Certificate)"), ("24042", "Beginning English as a Second Language Certificate of Completion"),
    ("36102", "Advanced English as a Second Language Certificate of Completion"),
    ("36107", "Intermediate English as a Second Language Certificate if Completion"),
    ("19558", "Financial Planning & Investment Certificate"), ("19559", "Management Certificate"),
    ("19561", "International Business Certificate"), ("32199", "Phsysics AS-T Degree"),
    ("44640", "Data Science for Mathematics AS Degree"), ("45996", "CAM & CNC 3 Axis Mill Certificate"),
    ("19365", "Insurance Professional Certificate"), ("30031", "Human Resources Assistant Certificate"),
    ("42378", "Traditional Photography Certficate"), ("45394", "Marketing (Basic Certificate)"),
    ("46004", "CAM & CNC Lathe Y-Axis Certificate"), ("46050", "CAM & CNC Mill Advanced Certificate"),
    ("40846", "Administrative Medical Assisting Certificate of Competency"),
}

NOT_THE_STATES = "the view gives it the number %s, which the state's list holds for no program of the college"
VIEW = {
    "merced": {
        "40228": ("public_view_title_spelled", "ESL Advanced Skills Program", "the view adds the word Program"),
        "40738": ("public_view_title_spelled", "ESL Workforce Training Program", "the view adds the word Program"),
        "40737": ("public_view_title_spelled", "Essentials Skills for Employment and Job Retention", "the view says Essentials Skills"),
        "36258": ("public_view_other_number", "Automotive Master Technician (AS)", NOT_THE_STATES % "7722"),
        "43347": ("public_view_other_number", "Communication Studies 2.0 (AA-T)", "the view gives it the number 30638, the college's earlier "
                                                                            "degree in Communication Studies"),
        "40072": ("public_view_other_number", "Agriculture Animal Science (AS-T)", "the view gives it the number 40215, the college's "
                                                                                    "Agriculture Plant Science"),
        "31644": ("public_view_name_of_the_set", "ESL Beginning Skills Program (NC)", "the set holds no outcome of its own"),
        "31645": ("public_view_name_of_the_set", "ESL Intermediate Skills Program (NC)", "the set holds no outcome of its own"),
    },
    "glendale_community": {
        "35029": ("public_view_other_number", "Digital Content Specialist (Cert)", "the view gives it the number 35059, one digit off, "
                                                                                    "which the state holds for another college's program"),
        "36714": ("public_view_other_number", "Spanish Language (AA)", "the view gives it the number 02579, the college's degree in Spanish"),
    },
}
TWO_LISTS = {cn: "one set holds a lettered list and a plain one that say much the same in other words; both are kept"
             for cn in ("07720", "20808")}

PAGE = {
    "contra_costa": {
        "36057": ("page_of_the_newer_version", "the page is Public Health's (46301), approved in its place; the state lists 36057 "
                                               "for students finishing it only"),
        "46301": ("own_page", None),
    },
}

# San Francisco. The state lists six options of one A.S. degree and four specialties of one certificate apart; the catalog
# prints one list for each of the two programs, on the pages these records were read from.
_CNIT = ("Computer Networking and Information Technology", "own_page_set_of_the_program",
         "the catalog prints one list for the A.S. in Computer Networking and Information Technology, and this is one of its six options")
_CHW = ("Community Health Worker", "own_page_set_of_the_program",
        "the catalog prints one Community Health Worker certificate, and the state lists its specialties apart")
CATALOG = {
    "city_of_san_francisco": {
        **{cn: _CNIT for cn in ("17614", "17615", "17616", "17617", "17618", "17619")},
        **{cn: _CHW for cn in ("19040", "19855", "36958", "36959")},
        "36081": ("Critical Pacific Islands & Oceania Studies", "own_page", None),     # the record's own heading adds Studies
    },
}
_READ_FROM = "the catalog section its record was read from is another program's (%s), and the pages read print no outcomes under its own title"
UNREAD_PAGE = "its list stands on %s, which was not read"
CATALOG_LEFT = {
    "city_of_san_francisco": {
        "19037": _READ_FROM % "Liberal Arts and Sciences: Emphasis in Science and Mathematics, 17954",
        "46360": _READ_FROM % "the A.A.-T in Economics, 32869",
        "41353": UNREAD_PAGE % "page 352 of the 2025-26 catalog",
    },
}

# Read live on 2026-12-27 at 21:40 UTC.
LIVE_LACKS = {"antelope_valley": {"35818"}, "merced": {"40858"}}
LIVE_ONLY = {
    "glendale_community": {cn: (title, "Noncredit program") for cn, title in (
        ("24327", "General Office Clerk III"), ("24377", "General Office Clerk II"), ("38973", "Customer Service"),
        ("40846", "Administrative Medical Assisting"), ("40847", "Certified Nursing Aide"))},
}
# Glendale's sets call a noncredit award a Certificate of Completion or of Competency, or just a Certificate.
NONCREDIT_SAYS_CERTIFICATE = {"Glendale Community College"}
