#!/usr/bin/env python3
"""The pairs read one by one for rounds 3 and 4 of kb/_program_outcomes_add.py (S880, the missing pieces run).

A record and a printed set of outcomes meet by control number, or by exact title and award. Where neither says it, a
session read the two side by side on 2026-12-27 and wrote the pair here, with its reason. The builder files each pair
under a flag of its own and a lower confidence (RULES there). Nothing here is a score's guess.

    SETS_OF_THE_PROGRAM   (control number, set name): a set the program's own, though its name does not say so
    VIEW                  slug -> record -> (rule, the title the public eLumen view gives, why)
    TWO_LISTS             records whose set in the view holds two lists in different words
    PAGE                  slug -> record -> (rule, why), for a catalog page two records share, or one that prints another
                          title or award
    PAGE_LEFT             slug -> record -> the reason its catalog page gives it nothing, though it prints outcomes
    ONLY                  slug -> (words of an outcome, whose they are, the records of ours they are for), where an outcome's
                          own words are for one award and the page prints it for another too
    CUT_SHORT             slug -> outcomes the page itself prints cut short, which no record takes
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

_LISTED_TWICE = "the state lists the program twice under one title and award, and the catalog prints one page; %s is the newer number"
_FINISHING = "the page is the newer version's (%s); the state lists this one for students finishing it only"
PAGE = {
    "contra_costa": {
        "36057": ("page_of_the_newer_version", "the page is Public Health's (46301), approved in its place; the state lists 36057 "
                                               "for students finishing it only"),
        "46301": ("own_page", None),
    },
    # Reedley's catalog sets the award after the title (Machinist, Certificate of Achievement). The state lists two of its
    # programs twice, each active under two numbers, and the catalog prints one page for each.
    "reedley": {
        "01757": ("own_page_other_award", "the page is the transfer degree's, Agriculture Animal Science, which the state lists apart (33596)"),
        "18622": ("own_page_title_spelled", "the page says Arts & Sciences; its courses and its outcome are in art, literature, history, music "
                                            "and philosophy"),
        "19364": ("own_page_of_two_versions", _LISTED_TWICE % "46450"),
        "46450": ("own_page", None),
        "33687": ("own_page_of_two_versions", _LISTED_TWICE % "46449"),
        "46449": ("own_page", None),
        "44449": ("own_page_title_spelled", "the page is headed Engineering: Land Surveying, under which the state lists the degree a second "
                                            "time (43229)"),
        "43491": ("own_page_title_spelled", "the page is headed Engineering: Land Surveying"),
        "44046": ("own_page_title_spelled", "the page is headed Advanced Learning Design"),
        "45660": ("own_page_title_spelled", "the page prints the award as Certificate in, with nothing after it; its 15 units are the award's"),
        "38064": ("own_page_title_renamed", "the page is headed Vocal Music"),
        "38074": ("own_page_title_renamed", "the page is headed Instrumental Music"),
        "20762": ("own_page_title_renamed", "the page is headed Associate Teacher, a name the state lists for no certificate of the college"),
    },
    "merritt": {
        "22016": ("own_page_title_renamed", "the page is headed Real Estate Broker; the state lists no other Real Estate certificate of the college"),
        "32928": ("own_page_title_spelled", "the page's title adds 2.0, for the newer transfer model"),
    },
    "cuesta": {
        "31857": ("own_page_of_two_versions", _FINISHING % "Communication Studies 2.0, 42763"),
        "32153": ("own_page_of_two_versions", _FINISHING % "Business Administration 2.0, 41742"),
        "36266": ("own_page_of_two_versions", _FINISHING % "Public Health, 44556"),
    },
    # Santa Ana prints each program's control number. Three pages print a transfer degree's, and three sets are about something else.
    "santa_ana": {
        "04238": ("own_page_other_award", "the page is the transfer degree's, which the state lists apart (32436)"),
        "04244": ("own_page_other_award", "the page is the transfer degree's, Physics 2.0, which the state lists apart (46226)"),
        "04245": ("own_page_other_award", "the page is the transfer degree's, which the state lists apart (35021)"),
        "32959": ("own_page_words_of_something_else", "its lines are the college's plans, such as 10 students completing by 2026"),
        "41874": ("own_page_words_of_something_else", "its lines are the college's plans, such as offering the certificate with three other "
                                                      "colleges"),
        "40653": ("own_page_words_of_something_else", "its lines are those of Nutrition and Dietetics (35983), word for word"),
    },
    "irvine_valley": {
        "30627": ("own_page_of_two_versions", _FINISHING % "Communication Studies 2.0, 43027"),
        "36638": ("own_page_words_of_something_else", "its lines are the college's plans, such as creating the program and its courses"),
    },
    "feather_river": {
        "18714": ("own_page_title_renamed", "the page is headed General Studies: Arts and Humanities Emphasis; the state's title is "
                                            "Liberal Arts: Fine Arts and Humanities"),
        "18718": ("own_page_title_spelled", "the page adds the word Emphasis"),
        "20859": ("own_page_other_award", "the page is headed Fundamentals of Horse Training Skills, a Certificate of Specialization of "
                                          "15 units; the state lists a Certificate of Achievement of 18 units or more"),
        "44510": ("own_page_title_spelled", "the state's title adds 2.0, for the newer transfer model"),
        "44639": ("own_page_other_award", "the page is the transfer degree's, Agriculture Business - A.S.-T, which the state lists apart "
                                          "(44471)"),
    },
}
# Hartnell's catalog shortens a title or sets its field first.
_SAYS = "the page says %s"
PAGE["hartnell"] = {
    **{cn: ("own_page_title_spelled", _SAYS % title) for cn, title in (
        ("08871", "Computer Science and Info Systems-Computer Science Option"),
        ("31593", "Computer Science and Info Systems-Computer Science Option"),
        ("31592", "Computer Science and Info Systems-Network & Security Option"),
        ("15426", "CSIS - Digital Web & Mobile Development"), ("21424", "CSIS-Web Development Option"),
        ("37130", "CSIS-Mobile Development Option"), ("32529", "Advanced Diesel Technology"), ("35065", "Theater Arts & Cinema"),
        ("39248", "Nursing-Vocational Nursing"), ("42385", "Agriculture-Food Safety"),
        ("43066", "Emergency Medical Technician; its 12 units are the award's"))},
    "11803": ("own_page_title_renamed", "the page is headed Agriculture With an Area of Emphasis, and Agriculture Business is one of its six "
                                        "emphases"),
    "31146": ("own_page_of_two_versions", _FINISHING % "Communication Studies 2.0, 43620"),
    "35458": ("own_page_of_two_versions", "the page is the newer version's (Public Health, 44729), which the state lists as active"),
}
_PAGE_OF = "the catalog page its record was read from is another program's (%s)"
PAGE_LEFT = {
    "reedley": {"32018": _PAGE_OF % "Physical Science, 01787"},
}
CUT_SHORT = {"reedley": ("Identify safety hazards inv",),
             "hartnell": ("Function as ethical and competent entry-level substance abuse.",)}      # its A.A. page says: substance abuse counselors
ONLY = {
    # The Teacher certificate prints the transfer degree's list, its last line included.
    "feather_river": (("(AS_T degree only)", "the transfer degree", ()),),
    "foothill": (
        ("(Cybersecurity certificate)", "the Cybersecurity certificate", ("41328",)),
        ("Residential Wireman students", "the Residential Wireman certificate", ("39838",)),
        ("After five years of classroom and work experience", "the five-year Inside Wireman program", ("17590", "20084")),
        ("in accordance with ASHP/ACPE accreditation requirements", "the advanced-level, accredited program", ("15549",)),
    ),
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
CATALOG_LEFT = {
    "city_of_san_francisco": {
        "19037": _READ_FROM % "Liberal Arts and Sciences: Emphasis in Science and Mathematics, 17954",
        "46360": _READ_FROM % "the A.A.-T in Economics, 32869",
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
