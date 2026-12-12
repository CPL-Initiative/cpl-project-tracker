# The statewide ACCT move and its unfold: dry run (S793)

Sam's ruling, in session S793 on 2026-12-11, confirms the moves approved 2026-12-10 and the unfold rule himself. Nothing here is applied. The code moves file as `kb/migrations/2026-12-11_s793_subjects_acct_moves.sql`; the unfold applies in a follow-up PR after review and a fresh read (`fresh_read.sql`). Local subject codes never change.

## Counts

- codes moved: 86
- credit courses under them: 1009
- courses in folds of another discipline: 486
- merge pointers to drop: 22
- folds moved whole: 34
- folds retired: 0
- folds left smaller: 43
- fates: exempt 249, held 46, stays 523, unfold 191
- unfold operations: split 36, whole fold move 76, whole move 19

## Gates

- V2_new_ids_unique_and_free: pass
- V3_prefix_is_the_new_code: pass
- V5_one_member_one_fate: pass
- V6_no_exempt_fold_touched: pass
- V7_local_codes_unchanged: pass

## Code moves (86)

| College | Local code | Printed title | Class | Was | Band |
|---|---|---|---|---|---|
| Allan Hancock College | ACCT | Accounting | CLEAR | BUSI | credit |
| American River College | ACCT | Accounting | CLEAR | BUSI | credit |
| Antelope Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| Barstow Community College | ACCT | Accounting | CLEAR | BUSI | credit |
| Butte College | ACCT | Accounting | CLEAR | BUSI | credit |
| Cañada College | ACTG | Accounting | CLEAR | BUSI | credit |
| Cabrillo College | ACCT | Accounting | CLEAR | BUSI | credit |
| Cerritos College | ACCT | Accounting | CLEAR | BUSI | credit |
| Chaffey College | ACCTG | Accounting | CLEAR | BUSI | credit |
| City College of San Francisco | ACCT | Accounting | CLEAR | BUSI | credit |
| Clovis Community College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Coastline Community College | ACCT | Accounting | CLEAR | BUSI | credit |
| College of San Mateo | ACTG | Accounting | CLEAR | BUSI | credit |
| College of the Desert | BUAC | Business/Accounting | MIXED | BUSI | credit |
| College of the Sequoias | ACCT | Accounting | CLEAR | BUSI | credit |
| Copper Mountain College | ACCT | Accounting | CLEAR | BUSI | credit |
| Copper Mountain College | BUAC | Business – Accounting | MIXED | BUSI | credit |
| Cosumnes River College | ACCT | Accounting | CLEAR | BUSI | credit |
| Crafton Hills College | ACCT | Accounting | CLEAR | BUSI | credit |
| Cuesta College | ACCT | Accounting | CLEAR | BUSI | credit |
| Cypress College | ACCT | Accounting | CLEAR | BUSI | credit |
| De Anza College | ACCT | Accounting | CLEAR | BUSI | credit |
| Diablo Valley College | BUSAC | Business Accounting | MIXED | BUSI | credit |
| East Los Angeles College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Evergreen Valley College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Folsom Lake College | ACCT | Accounting | CLEAR | BUSI | credit |
| Foothill College | ACTG | Accounting | CLEAR | BUSI | credit |
| Fresno City College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Fullerton College | ACCT | Accounting | CLEAR | BUSI | credit |
| Gavilan College | ACCT | Accounting | CLEAR | BUSI | credit |
| Glendale Community College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Golden West College | ACCT | Accounting | CLEAR | BUSI | credit |
| Imperial Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| Irvine Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| Long Beach City College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles City College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Harbor College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Mission College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Pierce College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Southwest College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Trade-Technical College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Los Angeles Valley College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Madera College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Merced College | ACTG | Accounting | CLEAR | BUSI | credit |
| MiraCosta College | ACCT | Accounting | CLEAR | BUSI | credit |
| Mission College | ACC | Accounting | CLEAR | BUSI | credit |
| Moorpark College | ACCT | Accounting | CLEAR | BUSI | credit |
| Moreno Valley College | ACC | Accounting | CLEAR | BUSI | credit |
| Mt. San Antonio College | BUSA | Business: Accounting | MIXED | BUSI | credit |
| Mt. San Jacinto College | ACCT | Accounting/Bookkeeping | MIXED | BUSI | credit |
| Napa Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| Norco College | ACC | Accounting | CLEAR | BUSI | credit |
| North Orange Continuing Education | BUSA | Business Accounting | MIXED | VOCE | nc:short-term-vocational |
| Orange Coast College | ACCT | Accounting | CLEAR | BUSI | credit |
| Oxnard College | ACCT | Accounting | CLEAR | BUSI | credit |
| Palo Verde College | ACC | Accounting | CLEAR | BUSI | credit |
| Palomar College | ACCT | Accounting | CLEAR | BUSI | credit |
| Pasadena City College | ACCT | Accounting | CLEAR | BUSI | credit |
| Porterville College | ACCT | Accounting | CLEAR | BUSI | credit |
| Reedley College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Rio Hondo College | ACCT | Accounting | CLEAR | BUSI | credit |
| Riverside City College | ACC | Accounting | CLEAR | BUSI | credit |
| Sacramento City College | ACCT | Accounting | CLEAR | BUSI | credit |
| Saddleback College | ACCT | Accounting | CLEAR | BUSI | credit |
| San Bernardino Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| San Diego City College | ACCT | Accounting | CLEAR | BUSI | credit |
| San Diego Mesa College | ACCT | Accounting | CLEAR | BUSI | credit |
| San Diego Miramar College | ACCT | Accounting | CLEAR | BUSI | credit |
| San Joaquin Delta College | ACCT | Accounting | CLEAR | BUSI | whole |
| San Jose City College | ACCOUNTING (ACCTG) | Accounting | CLEAR | BUSI | credit |
| San Jose City College | ACCTG | Accounting | CLEAR | BUSI | whole |
| Santa Ana College | ACCT | Accounting | CLEAR | BUSI | credit |
| Santa Barbara City College | ACCT | Accounting | CLEAR | BUSI | credit |
| Santa Barbara City College | ACTV | Accounting Vocational | CLEAR | none | nc:short-term-vocational |
| Santa Barbara City College | ACTV | Accounting Vocational | CLEAR | none | nc:workforce-preparation |
| Santa Monica College | ACCTG | Accounting | CLEAR | BUSI | credit |
| Santiago Canyon College | ACCT | Accounting | CLEAR | BUSI | credit |
| Shasta College | ACCT | Accounting | CLEAR | BUSI | credit |
| Skyline College | ACTG | Accounting | CLEAR | BUSI | credit |
| Solano Community College | ACCT | Accounting | CLEAR | BUSI | credit |
| Southwestern College | ACCT | Accounting | CLEAR | BUSI | credit |
| Ventura College | ACCT | Accounting | CLEAR | BUSI | credit |
| West Los Angeles College | ACCTG | Accounting | CLEAR | BUSI | credit |
| West Valley College | ACCT | Accounting | CLEAR | BUSI | credit |
| Woodland Community College | ACCT | Accounting | CLEAR | BUSI | credit |
| Yuba College | ACCT | Accounting | CLEAR | BUSI | credit |

## Courses in folds of another discipline

| College | Course | Title | Own id | Fold (root) | Fold discipline | Members | Fate | Why |
|---|---|---|---|---|---|---:|---|---|
| Allan Hancock College | ACCT 100 | Accounting for Entrepreneurs | BUSI M1037 | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Allan Hancock College | ACCT 317 | Bookkeeping 1 | BUSI M10AG | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Allan Hancock College | ACCT 327 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| American River College | ACCT 111 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| American River College | ACCT 121 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| American River College | ACCT 341 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Antelope Valley College | ACCT 111 | Bookkeeping | BUSI M1143 | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| Antelope Valley College | ACCT 121 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Barstow Community College | ACCT 5 | Personal Financial Planning | SOCS M1051 | SOCS M1051 | Social Science | 10 | exempt | pinned ready (SOCS M1051) |
| Butte College | ACCT 100 | QuickBooks Pro-Computerized Accounting | BUSI M10EG | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Butte College | ACCT 110 | Accounting for Payroll | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Butte College | ACCT 128 | Small Business Accounting | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Butte College | ACCT 53 | Governmental and Non-Profit Accounting | BUSI M1057 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Cabrillo College | ACCT 151A | Introduction to Accounting: Bookkeeping Concepts | BUSI M1020 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Cabrillo College | ACCT 155 | Payroll Tax Accounting with Accounting Software | BUSI M1005 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Cabrillo College | ACCT 163 | Using QuickBooks | BUSI M1440 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Cabrillo College | ACCT 59 | Fraud Examination | BUSI M1294 | BUSI M1294 | Business | 6 | exempt | pinned ready (BUSI M1294) |
| Cabrillo College | ACCT 6 | Spreadsheets for Accounting | BUSI M10HC | VOCE M1002 | Vocational | 18 | exempt | top-500 (VOCE M1002) |
| Cabrillo College | ACCT 67 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Cañada College | ACTG 180 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Cañada College | ACTG 200 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| Cerritos College | ACCT 130 | Payroll Tax Accounting | BUSI M10GY | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Cerritos College | ACCT 160 | Accounting for QuickBooks for Certification | BUSI M10DY | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Cerritos College | ACCT 201 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Cerritos College | ACCT 231 | Current Topics In Payroll Accounting | BUSI M10EN | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Cerritos College | ACCT 240 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Cerritos College | ACCT 260 | Governmental and Not-For-Profit Accounting | BUSI M1059 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Cerritos College | ACCT 60 | Quickbooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Chaffey College | ACCTG 430 | Accounting for Governmental and Not-for-Profit Organizations | BUSI M10FX | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Chaffey College | ACCTG 435 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Chaffey College | ACCTG 485 | Bookkeeping | BUSI M1143 | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| Chaffey College | ACCTG 70 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| City College of San Francisco | ACCT 51 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| City College of San Francisco | ACCT 55 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| City College of San Francisco | ACCT 57 | Accounting with QuickBooks | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Clovis Community College | ACCTG 31 | COMPUTERIZED ACCOUNTING | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Clovis Community College | ACCTG 81 | SMALL BUSINESS ACCOUNTING | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Coastline Community College | ACCT C107 | Accounting with QuickBooks | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Coastline Community College | ACCT C112 | Intermediate Accounting 1 | BUSI M1001 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| College of San Mateo | ACTG 103 | Ten-Key Skills | BUSI M1377 | BUSI M1377 | Business | 11 | exempt | top-500 (BUSI M1377) |
| College of San Mateo | ACTG 119 | Personal Financial Planning | SOCS M1051 | SOCS M1051 | Social Science | 10 | exempt | pinned ready (SOCS M1051) |
| College of San Mateo | ACTG 161 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| College of San Mateo | ACTG 165 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| College of the Desert | BUAC 10 | Accounting With QuickBooks | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| College of the Desert | BUAC 13 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| College of the Desert | BUAC 19 | Excel Spreadsheets for Accounting | BUSI M1043 | VOCE M1002 | Vocational | 18 | exempt | top-500 (VOCE M1002) |
| College of the Desert | BUAC 51 | Accounting for Entrepreneurs and Business Managers | BUSI M10DH | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| College of the Desert | BUAC 66 | Fundamentals of Bookkeeping | BUSI M1145 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Copper Mountain College | ACCT 3 | Introduction to Governmental and Not-for-Profit Accounting | BUSI M10FU | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Copper Mountain College | BUAC 66 | Bookkeeping | BUSI M1143 | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| Cosumnes River College | ACCT 111 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Cosumnes River College | ACCT 121 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Cosumnes River College | ACCT 341 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Crafton Hills College | ACCT 105 | Accounting  with QuickBooks and Excel | BUSI M10EZ | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Cuesta College | ACCT 252A | COMPUTERIZED ACCOUNTING - QUICKBOOKS I | BUSI M10ED | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Cuesta College | ACCT 252B | COMPUTERIZED ACCOUNTING - QUICKBOOKS II | BUSI M10EE | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Cypress College | ACCT 107 C | Computerized Accounting with QuickBooks | BUSI M1030 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Cypress College | ACCT 201 C | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Cypress College | ACCT 202 C | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| De Anza College | ACCT 051A | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| De Anza College | ACCT 64 | Payroll and Business Tax Accounting | BUSI M1023 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| De Anza College | ACCT 66 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| De Anza College | ACCT 88 | Excel Spreadsheets for Accounting | BUSI M1043 | VOCE M1002 | Vocational | 18 | exempt | top-500 (VOCE M1002) |
| Diablo Valley College | BUSAC 185 | QuickBooks Accounting for Business I | BUSI M10DM | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Diablo Valley College | BUSAC 188 | QuickBooks Accounting for Business II | BUSI M10DN | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Diablo Valley College | BUSAC 190 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Diablo Valley College | BUSAC 282 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Diablo Valley College | BUSAC 284 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Diablo Valley College | BUSAC 286 | Governmental and Not-For-Profit Accounting | BUSI M1059 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| East Los Angeles College | ACCTG 11 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| East Los Angeles College | ACCTG 17 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| East Los Angeles College | ACCTG 2 | Introductory Accounting II | BUSI M1071 | BUSI M1071 | Business | 3 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1071) |
| East Los Angeles College | ACCTG 21 | Bookkeeping and Accounting I | BUSI M1021 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| East Los Angeles College | ACCTG 3 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| East Los Angeles College | ACCTG 32 | Accounting Using QuickBooks Pro | BUSI M1086 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Evergreen Valley College | ACCTG 22 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Evergreen Valley College | ACCTG 30 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| Evergreen Valley College | ACCTG 62 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Folsom Lake College | ACCT 111 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Folsom Lake College | ACCT 121 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Folsom Lake College | ACCT 341 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Foothill College | ACTG 001A | FINANCIAL ACCOUNTING I | BUSI M1049 | BUSI M1049 | Business | 3 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1049) |
| Foothill College | ACTG 001B | FINANCIAL ACCOUNTING II | BUSI M1050 | BUSI M1050 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1050) |
| Foothill College | ACTG 051A | INTERMEDIATE ACCOUNTING I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Foothill College | ACTG 064A | COMPUTERIZED ACCOUNTING PRACTICE USING QUICKBOOKS | BUSI M10EF | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Foothill College | ACTG 59 | FRAUD EXAMINATION | BUSI M1294 | BUSI M1294 | Business | 6 | exempt | pinned ready (BUSI M1294) |
| Foothill College | ACTG 60 | ACCOUNTING FOR SMALL BUSINESS | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Foothill College | ACTG 65 | PAYROLL & BUSINESS TAX ACCOUNTING | BUSI M10DP | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Foothill College | ACTG 66 | COST ACCOUNTING | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Foothill College | ACTG 75 | ACCOUNTING FOR GOVERNMENT & NOT-FOR-PROFIT | BUSI M10FR | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Fresno City College | ACCTG 52 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Fresno City College | ACCTG 56 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Fresno City College | ACCTG 70 | QuickBooks Fundamentals | BUSI M11KL | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Fresno City College | ACCTG 80 | Accounting for Managers | BUSI M1081 | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Fullerton College | ACCT 001 F | Accounting for Small Business | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Fullerton College | ACCT 100 F | Small Business Accounting | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Fullerton College | ACCT 104 F | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Fullerton College | ACCT 107 F | Computerized Accounting with QuickBooks | BUSI M1030 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Fullerton College | ACCT 110 F | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Fullerton College | ACCT 202 F | Introduction to Cost Accounting | BUSI M1033 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Gavilan College | ACCT 105 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Gavilan College | ACCT 120 | Computerized Accounting - QuickBooks | BUSI M1030 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Glendale Community College | ACCTG 101H | Honors Financial Accounting | BUSI M1048 | BUSI M1048 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1048) |
| Glendale Community College | ACCTG 130 | PAYROLL ACCOUNTING | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Glendale Community College | ACCTG 201 | INTERMEDIATE ACCOUNTING I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Glendale Community College | ACCTG 235 | FRAUD EXAMINATION | BUSI M1294 | BUSI M1294 | Business | 6 | exempt | pinned ready (BUSI M1294) |
| Golden West College | ACCT G110 | Payroll Accounting And Taxation | BUSI M1083 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Golden West College | ACCT G120 | QuickBooks Accounting I | BUSI M10GC | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Golden West College | ACCT G121 | QuickBooks Accounting II | BUSI M10GG | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Golden West College | ACCT G130 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Golden West College | ACCT G210 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Golden West College | ACCT G211 | Intermediate Accounting 1 | BUSI M1001 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Golden West College | ACCT G235 | QuickBooks Pro for Accountants | BUSI M10BP | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Irvine Valley College | ACCT 1AH | Financial Accounting Honors | BUSI M1047 | BUSI M1047 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1047) |
| Irvine Valley College | ACCT 1BH | MANAGERIAL ACCOUNTING HONORS | BUSI M1060 | BUSI M1060 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1060) |
| Irvine Valley College | ACCT 202A | INTERMEDIATE ACCOUNTING I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Irvine Valley College | ACCT 203 | COST ACCOUNTING | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Irvine Valley College | ACCT 204 | ACCOUNTING APPLICATION: QUICKBOOKS | BUSI M10CL | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Irvine Valley College | ACCT 205 | PAYROLL ACCOUNTING AND TAXATION | BUSI M1083 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Irvine Valley College | ACCT 215 | BOOKKEEPING AND GENERAL ACCOUNTING | BUSI M10DB | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Long Beach City College | ACCTG 230 | Quickbooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Los Angeles City College | ACCTG 11 | COST ACCOUNTING | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Los Angeles City College | ACCTG 17 | PAYROLL ACCOUNTING | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Los Angeles City College | ACCTG 21 | BOOKKEEPING AND ACCOUNTING I | BUSI M1021 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Los Angeles Harbor College | ACCTG 11 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Los Angeles Harbor College | ACCTG 3 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Los Angeles Harbor College | ACCTG 32 | ACCOUNTING USING QUICKBOOKS PRO | BUSI M1086 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Los Angeles Pierce College | ACCTG 17 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Los Angeles Pierce College | ACCTG 2 | Introductory Accounting II | BUSI M1071 | BUSI M1071 | Business | 3 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1071) |
| Los Angeles Southwest College | ACCTG 17 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Los Angeles Southwest College | ACCTG 2 | Introductory Accounting II | BUSI M1071 | BUSI M1071 | Business | 3 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1071) |
| Los Angeles Trade-Technical College | ACCTG 11 | COST ACCOUNTING | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Los Angeles Trade-Technical College | ACCTG 18 | COMPUTERIZED PAYROLL ACCOUNTING | BUSI M1028 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Los Angeles Trade-Technical College | ACCTG 21 | BOOKKEEPING AND ACCOUNTING I | BUSI M1021 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Los Angeles Trade-Technical College | ACCTG 3 | INTERMEDIATE ACCOUNTING I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Los Angeles Valley College | ACCTG 11 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Los Angeles Valley College | ACCTG 18 | Computerized Payroll Accounting | BUSI M1028 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Los Angeles Valley College | ACCTG 3 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Madera College | ACCTG 31 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Merced College | ACTG 31 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Merced College | ACTG 52 | Payroll Records & Accounting | BUSI M10GX | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| MiraCosta College | ACCT 104 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| MiraCosta College | ACCT 148 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| MiraCosta College | ACCT 158 | Business Mathematics | BUSI M1202 | BUSI M1202 | Business | 46 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1202) |
| MiraCosta College | ACCT 204 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Mission College | ACC 057A | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Mission College | ACC 058A | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Mission College | ACC 23 | Small Business Accounting | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Mission College | ACC 46 | Personal Finance | BUSI M1308 | BUSI M1308 | Business | 50 | exempt | top-500 (BUSI M1308) |
| Mission College | ACC 52 | Payroll and Business Tax Accounting | BUSI M1023 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Mission College | ACC 61 | QuickBooks: Online Software | BUSI M11SN | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Moorpark College | ACCT M70 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Moreno Valley College | ACC 55 | Applied Accounting/Bookkeeping | BUSI M1014 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Moreno Valley College | ACC 62 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Moreno Valley College | ACC 65 | QuickBooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Mt. San Antonio College | BUSA 21 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Mt. San Antonio College | BUSA 52 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Mt. San Antonio College | BUSA 68 | Business Mathematics | BUSI M1202 | BUSI M1202 | Business | 46 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1202) |
| Mt. San Antonio College | BUSA 70 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Mt. San Antonio College | BUSA 71 | Personal Financial Planning | SOCS M1051 | SOCS M1051 | Social Science | 10 | exempt | pinned ready (SOCS M1051) |
| Mt. San Antonio College | BUSA 72 | Bookkeeping - Accounting | BUSI M1019 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Mt. San Jacinto College | ACCT 626 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Mt. San Jacinto College | ACCT 740 | Accounting for Non-Accountants and Entrepreneurs | BUSI M10BL | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Mt. San Jacinto College | ACCT 776 | Bookkeeping (formerly ACCT-076) | BUSI M10AA | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| Mt. San Jacinto College | ACCT 777 | QuickBooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Norco College | ACC 1A | Principles of Accounting I | BUSI M1067 | BUSI M1067 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1067) |
| Norco College | ACC 1B | Principles of Accounting II | BUSI M1072 | BUSI M1072 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1072) |
| Norco College | ACC 40 | Accounting for Managers | BUSI M1081 | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Norco College | ACC 55 | Applied Accounting/Bookkeeping | BUSI M1014 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Norco College | ACC 62 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Norco College | ACC 65 | QuickBooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Norco College | ACC 66 | Governmental and Non-Profit Accounting | BUSI M1057 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Orange Coast College | ACCT A112 | Accounting with QuickBooks | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Orange Coast College | ACCT A210 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Orange Coast College | ACCT A212 | Intermediate Accounting 1 | BUSI M1001 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Orange Coast College | ACCT A216 | Not-for-Profit Accounting | BUSI M10GV | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Oxnard College | ACCT R106 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Oxnard College | ACCT R107 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Palomar College | ACCT 101 | BOOKKEEPING | BUSI M1143 | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| Palomar College | ACCT 110 | QUICKBOOKS | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| Pasadena City College | ACCT 001AH | Honors Financial Accounting | BUSI M1048 | BUSI M1048 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1048) |
| Pasadena City College | ACCT 10 | Bookkeeping-Accounting | BUSI M1019 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Pasadena City College | ACCT 104A | Computerized Accounting - QuickBooks | BUSI M1030 | BUSI M1434 | Business | 18 | exempt | top-500 (BUSI M1434) |
| Pasadena City College | ACCT 104B | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Reedley College | ACCTG 31 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Rio Hondo College | ACCT 103 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Rio Hondo College | ACCT 106 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Rio Hondo College | ACCT 203 | Introduction to Cost Accounting | BUSI M1033 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Riverside City College | ACC 1A | Principles of Accounting I | BUSI M1067 | BUSI M1067 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1067) |
| Riverside City College | ACC 1B | Principles of Accounting II | BUSI M1072 | BUSI M1072 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1072) |
| Riverside City College | ACC 40 | Accounting for Managers | BUSI M1081 | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Riverside City College | ACC 55 | Applied Accounting/Bookkeeping | BUSI M1014 | BUSI M1019 | Business | 25 | exempt | top-500 (BUSI M1019) |
| Riverside City College | ACC 62 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Riverside City College | ACC 65 | QuickBooks Accounting | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Riverside City College | ACC 66 | Non-Profit and Governmental Accounting | BUSI M10FW | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| Sacramento City College | ACCT 109 | Introduction to Ethics and Fraud in Accounting | BUSI M10EX | BUSI M1294 | Business | 6 | exempt | pinned ready (BUSI M1294) |
| Sacramento City College | ACCT 111 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Sacramento City College | ACCT 121 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Sacramento City College | ACCT 341 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Saddleback College | ACCT 202A | INTERMEDIATE ACCOUNTING I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Saddleback College | ACCT 203 | COST ACCOUNTING | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Saddleback College | ACCT 276 | ACCOUNTING FRAUD EXAMINATION | BUSI M10EY | BUSI M1294 | Business | 6 | exempt | pinned ready (BUSI M1294) |
| San Bernardino Valley College | ACCT 10 | Bookkeeping | BUSI M1143 | BUSI M1143 | Business | 11 | exempt | pinned ready (BUSI M1143) |
| San Bernardino Valley College | ACCT 47 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| San Bernardino Valley College | ACCT 90 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| San Diego City College | ACCT 125 | Government & Not-for-Profit Accounting | BUSI M1055 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| San Diego City College | ACCT 201A | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| San Diego Mesa College | ACCT 125 | Government & Not-for-Profit Accounting | BUSI M1055 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| San Diego Mesa College | ACCT 201A | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| San Diego Miramar College | ACCT 125 | Government & Not-for-Profit Accounting | BUSI M1055 | BUSI M1057 | Business | 14 | exempt | top-500 (BUSI M1057) |
| San Diego Miramar College | ACCT 201A | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| San Jose City College | ACCOUNTING (ACCTG) 30 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| San Jose City College | ACCOUNTING (ACCTG) 50 | Personal Financial Planning | SOCS M1051 | SOCS M1051 | Social Science | 10 | exempt | pinned ready (SOCS M1051) |
| San Jose City College | ACCOUNTING (ACCTG) 62 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Santa Ana College | ACCT 120 | QuickBooks Online | BUSI M1426 | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Santa Ana College | ACCT 202 | Cost Accounting for Construction Engineering | BUSI M1031 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Santa Ana College | ACCT 204 | Managerial Cost Accounting | BUSI M1034 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Santa Ana College | ACCT 205 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Santa Ana College | ACCT 32 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Santa Ana College | ACCT 35 | QuickBooks I | BUSI M1334 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Santa Ana College | ACCT 36 | QuickBooks II | BUSI M1340 | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Santa Barbara City College | ACCT 130 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Santa Barbara City College | ACCT 160 | Accounting With Quickbooks | BUSI M1088 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Santa Monica College | ACCTG 11 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Santa Monica College | ACCTG 23 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Santa Monica College | ACCTG 41 | Accounting for Entrepreneurs | BUSI M1037 | BUSI M1037 | Business | 11 | exempt | pinned ready (BUSI M1037) |
| Santiago Canyon College | ACCT 100 | Accounting for Small Business | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| Santiago Canyon College | ACCT 135 | QuickBooks I | BUSI M1334 | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Santiago Canyon College | ACCT 136 | QuickBooks II | BUSI M1340 | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Santiago Canyon College | ACCT 204 | Managerial Cost Accounting | BUSI M1034 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Santiago Canyon College | ACCT 205 | Intermediate Accounting I | BUSI M1064 | BUSI M1001 | Business | 28 | exempt | top-500 (BUSI M1001) |
| Santiago Canyon College | ACCT 35 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| Shasta College | ACCT 103 | QuickBooks Online | BUSI M1426 | BUSI M1340 | Business | 12 | exempt | top-500 (BUSI M1340) |
| Shasta College | ACCT 104 | Payroll Accounting | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Skyline College | ACTG 103 | Ten-Key Skills | BUSI M1377 | BUSI M1377 | Business | 11 | exempt | top-500 (BUSI M1377) |
| Skyline College | ACTG 146 | Accounting for Payroll | BUSI M1082 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Skyline College | ACTG 200 | QuickBooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| Solano Community College | ACCT 177 | Cost Accounting | BUSI M1032 | BUSI M1032 | Business | 46 | exempt | top-500 (BUSI M1032) |
| Southwestern College | ACCT 12 | COMPUTERIZED ACCOUNTING | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Ventura College | ACCT V04 | Computerized Payroll Accounting | BUSI M1028 | BUSI M1082 | Business | 55 | exempt | top-500 (BUSI M1082) |
| Ventura College | ACCT V08 | Quickbooks | BUSI M1439 | BUSI M1439 | Business | 18 | exempt | top-500 (BUSI M1439) |
| West Valley College | ACCT 40 | Personal Finance | BUSI M1308 | BUSI M1308 | Business | 50 | exempt | top-500 (BUSI M1308) |
| West Valley College | ACCT 50 | Accounting for Small Business | BUSI M1024 | BUSI M1024 | Business | 13 | exempt | top-500 (BUSI M1024) |
| West Valley College | ACCT 60 | Accounting Fundamentals: Quickbooks | BUSI M10FM | BUSI M1088 | Business | 23 | exempt | top-500 (BUSI M1088) |
| Woodland Community College | ACCT 3 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| Yuba College | ACCT 11 | Principles of Accounting-Financial | BUSI M9016 | BUSI M9016 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M9016) |
| Yuba College | ACCT 12 | Principles of Accounting-Managerial | BUSI M1080 | BUSI M1080 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1080) |
| Yuba College | ACCT 2L | Principles of Accounting-Managerial | BUSI M1080 | BUSI M1080 | Business | 2 | exempt | C-ID/CCN on the fold (promotions.json: BUSI M1080) |
| Yuba College | ACCT 3 | Computerized Accounting | BUSI M1027 | BUSI M1027 | Business | 27 | exempt | top-500 (BUSI M1027) |
| American River College | ACCT 498 | Work Experience in Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Antelope Valley College | ACCT 199 | Work Experience Education | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Butte College | ACCT 20 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Butte College | ACCT 99 | Work Experience-ACCT | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Cabrillo College | ACCT 99 | Accounting Internships/Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Cerritos College | ACCT 100 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| City College of San Francisco | ACCT 10 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Clovis Community College | ACCTG 19 | WORK EXPERIENCE EDUCATION, ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Coastline Community College | ACCT C100 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Coastline Community College | ACCT C281 | Work Based Learning | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Coastline Community College | ACCT C282 | Work Based Learning | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Coastline Community College | ACCT C283 | Work Based Learning | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Coastline Community College | ACCT C284 | Work Based Learning | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| College of the Desert | BUAC 095A | Accounting Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Cosumnes River College | ACCT 498 | Work Experience in Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Cuesta College | ACCT 253 | WORK EXPERIENCE IN ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Folsom Lake College | ACCT 498 | Work Experience in Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Fresno City College | ACCTG 19 | Work Experience Education | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Golden West College | ACCT G100 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Long Beach City College | ACCTG 200 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Los Angeles Valley College | ACCTG 911 | COOPERATIVE EDUCATION - ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Los Angeles Valley College | ACCTG 921 | COOPERATIVE EDUCATION - ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Los Angeles Valley College | ACCTG 931 | COOPERATIVE EDUCATION - ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Los Angeles Valley College | ACCTG 941 | COOPERATIVE EDUCATION - ACCOUNTING | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Madera College | ACCTG 19 | Work Experience Education,Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Madera College | ACCTG 19V | Cooperative Work Experience, Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| MiraCosta College | ACCT 299 | Occupational Work Experience Education | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Moorpark College | ACCT M01 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Moreno Valley College | ACC 200 | Accounting Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Mt. San Antonio College | BUSA 81 | Work Experience in Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Napa Valley College | ACCT 120 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Norco College | ACC 200 | Accounting Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Oxnard College | ACCT R100 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Reedley College | ACCTG 19 | Work Experience Education, Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Rio Hondo College | ACCT 100 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Rio Hondo College | ACCT 290 | Cooperative Work Experience/Internship for Accounting Related Fields | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Riverside City College | ACC 200 | Accounting Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Saddleback College | ACCT 180WE | ACCOUNTING WORK EXPERIENCE | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| San Diego City College | ACCT 270 | Accounting Internship / Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| San Diego Mesa College | ACCT 270 | Accounting Internship / Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| San Jose City College | ACCOUNTING (ACCTG) 138 | Work Experience | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Santa Ana College | ACCT 106 | Work Experience - Accounting | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Santa Ana College | ACCT 126 | Work Experience - VITA | WEXP M1001 | WEXP M1001 | Work Experience Instructors | 2190 | held | WEXP hold: work experience stays under WEXP |
| Santa Barbara City College | ACCT 110 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Solano Community College | ACCT 180 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Ventura College | ACCT V03 | Introduction to Accounting | BUSI M1077 | BSOT 127 X | Office Technologies | 17 | held | a person made the merge (BUSI M1077 by map@rccd.edu) |
| Allan Hancock College | ACCT 318 | Bookkeeping 2 | BUSI M10AR | BUSI M1446 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 101 | Fundamentals of College Accounting | BUSI M1025 | BUSI M1025 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 103 | Intermediate Accounting - Part I | BUSI M1065 | BUSI M1065 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 104 | Intermediate Accounting - Part II | BUSI M1070 | BUSI M1070 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 123 | Federal and California Individual Income Taxation | BUSI M1218 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 125 | Federal and State Individual Taxation | BUSI M1302 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 128 | Taxation of Corporations, Partnerships, Estates, and Trusts | BUSI M1255 | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 299 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 343 | Computer Spreadsheet Applications for Accounting | BUSI M1011 | BUSI M1011 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 361 | Ethics, Fraud, and Legal Issues for Accountants | BUSI M1004 | BUSI M1004 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| American River College | ACCT 499 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Antelope Valley College | ACCT 113 | Bookkeeping II | BUSI M10PA | BUSI M1446 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Antelope Valley College | ACCT 131 | Introduction to Income Tax | BUSI M1345 | BUSI M1345 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Butte College | ACCT 105 | Income Tax Preparation | BUSI M1346 | BUSI M1346 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Cabrillo College | ACCT 54B | Income Tax II, Corporations | BUSI M11AU | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Cabrillo College | ACCT 54C | Income Tax III, Partnerships, Estates and Trusts | BUSI M11GV | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Cañada College | ACTG 100 | Accounting Procedures | BUSI M1087 | BUSI M1087 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Cerritos College | ACCT 134 | Spreadsheet Accounting II | BUSI M10GH | BUSI M1011 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Cerritos College | ACCT 270 | Fundamentals Of Auditing | BUSI M1130 | BUSI M1130 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Cerritos College | ACCT 61 | Turbo Tax Accounting | BUSI M10HD | BUSI M1521 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| City College of San Francisco | ACCT 52 | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| City College of San Francisco | ACCT 59B | California Income Tax | BUSI M1220 | BUSI M1220 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Clovis Community College | ACCTG 10 | INTRODUCTION TO ACCOUNTING CYCLE FUNDAMENTALS | BUSI M10EQ | BUSI M1457 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Clovis Community College | ACCTG 146 | INCOME TAX – A SHORT COURSE | BUSI M1257 | BUSI M1257 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Clovis Community College | ACCTG 62 | TAX ACCOUNTING – BUSINESS ENTITIES | BUSI M10DG | BUSI M1332 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Clovis Community College | ACCTG 63 | ENROLLED AGENT PREP COURSE | BUSI M10JK | BUSI M1101 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Coastline Community College | ACCT C108 | Tax Return Preparation using Turbo Tax Software | BUSI M11SV | BUSI M1521 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Coastline Community College | ACCT C111 | Advanced QuickBooks | BUSI M10IT | BUSI M1453 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Coastline Community College | ACCT C114 | Intermediate Accounting 3 | BUSI M10AY | BUSI M1448 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Coastline Community College | ACCT C118 | Fundamentals of Auditing | BUSI M1130 | BUSI M1130 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 100 | Accounting Procedures | BUSI M1087 | BUSI M1087 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 106 | Accounting Cycle Survey | BUSI M10ER | BUSI M1457 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 176 | Enrolled Agent Exam Preparation | BUSI M1101 | BUSI M1101 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 181 | Taxation of Individuals Using Tax Software | BUSI M11MZ | BUSI M1350 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 183 | Taxation of Trusts, Gifts, and Estates Using Tax Software | BUSI M11GT | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 242 | Accounting Information Systems & Internal Controls | BUSI M10EL | BUSI M1456 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 261 | Tax Research & IRS Representation | BUSI M11OW | BUSI M1513 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 265 | Taxation of Rental Real Estate | BUSI M11GR | REAL M1052 | Real Estate | 6 | unfold | fold is Real Estate, the move makes it Accounting |
| College of San Mateo | ACTG 665MR | Tax Practice and Procedure | BUSI M11ST | BUSI M1482 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| College of San Mateo | ACTG 665MW | IRS Representation & Ethics | BUSI M11HA | BUSI M1513 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| College of the Desert | BUAC 4 | Tax Accounting I - Individuals | BUSI M1063 | BUSI M1063 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| College of the Desert | BUAC 5 | Tax Accounting II | BUSI M1073 | BUSI M1073 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Copper Mountain College | ACCT 4 | Tax Accounting I - Individuals | BUSI M1063 | BUSI M1063 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Copper Mountain College | ACCT 5 | Tax Accounting II - Business Entities | BUSI M10DF | BUSI M1332 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Copper Mountain College | BUAC 10 | Computer Accounting for Small Businesses | BUSI M10DT | BUSI M1455 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 101 | Fundamentals of College Accounting | BUSI M1025 | BUSI M1025 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 103 | Intermediate Accounting - Part I | BUSI M1065 | BUSI M1065 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 104 | Intermediate Accounting - Part II | BUSI M1070 | BUSI M1070 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 125 | Federal and State Individual Taxation | BUSI M1302 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 128 | Taxation of Corporations, Partnerships, Estates, and Trusts | BUSI M1255 | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 299 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Cosumnes River College | ACCT 499 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Crafton Hills College | ACCT 209 | Introduction to Managerial Accounting | BUSI M1078 | BUSI M1078 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Crafton Hills College | ACCT 32 | Federal and State Taxation | BUSI M11IR | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| De Anza College | ACCT 105 | Basic Financial Accounting Procedures | BUSI M1018 | BUSI M1018 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| De Anza College | ACCT 67 | Individual Income Taxation | BUSI M1343 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| De Anza College | ACCT 87AI | Computerized Accounting Programs I (Quickbooks) | BUSI M9015 | BUSI M9015 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| De Anza College | ACCT 90 | AI in Accounting | BUSI M1007 | BUSI M1007 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| East Los Angeles College | ACCTG 16 | Tax Accounting II | BUSI M1073 | BUSI M1073 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| East Los Angeles College | ACCTG 19 | Ethics for Accounting Professionals | BUSI M1040 | BUSI M1040 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 096A | Federal Income Taxation of Corporations | BUSI M11AT | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 096B | Federal Income Taxation of Partnerships | BUSI M11IP | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 096C | Advanced Federal Income Taxation | BUSI M10IL | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 101 | Bookkeeping for Small Business | BUSI M1144 | BUSI M1144 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 63 | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Evergreen Valley College | ACCTG 97 | Introduction to Income Tax | BUSI M1345 | BUSI M1345 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Folsom Lake College | ACCT 299 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Folsom Lake College | ACCT 361 | Ethics, Fraud, and Legal Issues for Accountants | BUSI M1004 | BUSI M1004 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Folsom Lake College | ACCT 499 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Foothill College | ACTG 01CH | HONORS MANAGERIAL ACCOUNTING | BUSI M1061 | BUSI M1061 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Foothill College | ACTG 051C | INTERMEDIATE ACCOUNTING III | BUSI M10GI | BUSI M1448 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Fresno City College | ACCTG 51 | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Fresno City College | ACCTG 54A | Principles of Auditing | BUSI M1131 | BUSI M1131 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Fresno City College | ACCTG 61 | Forensic Accounting | BUSI M1051 | BUSI M1051 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 112 F | Income Tax Procedure | BUSI M11MW | BUSI M1482 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 113 F | Income Tax Procedure - Business | BUSI M10TZ | BUSI M1482 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 201AF | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 201BF | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 204 F | Analysis of Financial Statements | BUSI M1112 | BUSI M1129 | Business | 6 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 222 F | Corporate Taxation | BUSI M11AS | BUSI M1464 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Fullerton College | ACCT 250 F | Forensic Accounting | BUSI M1051 | BUSI M1051 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Gavilan College | ACCT 121 | Spreadsheet - MS Excel | BUSI M1295 | BUSI M1295 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Glendale Community College | ACCTG 102H | Honors Managerial Accounting | BUSI M1061 | BUSI M1061 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Glendale Community College | ACCTG 120 | COMPUTERIZED ACCTG | BUSI M1089 | BUSI M1089 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G105 | Excel For Accounting and Finance | BUSI M1042 | BUSI M1042 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G111 | Individual Income Taxation | BUSI M1343 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G163 | Accounting Concepts for Small Businesses | BUSI M10DU | BUSI M1455 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G215 | Sarbanes-Oxley Act and Internal Controls | BUSI M10HM | BUSI M1460 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G220 | Forensic Accounting, Introduction | BUSI M1052 | BUSI M1051 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Golden West College | ACCT G250 | Analysis of Financial Statements | BUSI M1112 | BUSI M1129 | Business | 6 | unfold | fold is Business, the move makes it Accounting |
| Imperial Valley College | ACCT 99 | Practical Accounting | BUSI M1084 | BUSI M1084 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 112.1 | SPREADSHEETS I | BUSI M1335 | BUSI M1335 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 112.2 | SPREADSHEETS II | BUSI M1341 | BUSI M1341 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 206 | INDIVIDUAL INCOME TAXATION - FEDERAL AND STATE | BUSI M11IJ | BUSI M1505 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 206A | Individual Income Taxation- Federal | BUSI M11IL | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 207 | BUSINESS INCOME TAXATION - FEDERAL AND STATE | BUSI M10TC | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 208 | Tax Practices and Procedures | BUSI M1431 | BUSI M1431 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 212.3 | SPREADSHEETS III - CERTIFICATION | BUSI M1224 | BUSI M1224 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 253 | DATA ANALYTICS AND DESIGN (ALTERYX) | BUSI M1106 | BUSI M1106 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 254 | Data Analytics and Visualization (Tableau) | BUSI M1116 | ITIS M1295 | Computer Information Systems | 16 | unfold | fold is Computer Information Systems, the move makes it Accounting |
| Irvine Valley College | ACCT 275A | INTERNAL CONTROLS UNDER SARBANES-OXLEY | BUSI M11AK | BUSI M1460 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 275B | Auditing: Financial Statements | BUSI M10MP | BUSI M1129 | Business | 6 | unfold | fold is Business, the move makes it Accounting |
| Irvine Valley College | ACCT 52 | Data Analytics Fundamentals | BUSI M1115 | BUSI M1115 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Long Beach City College | ACCTG 229 | Spreadsheet Accounting | BUSI M10HB | BUSI M1011 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles City College | ACCTG 16 | TAX ACCOUNTING II | BUSI M1073 | BUSI M1073 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles City College | ACCTG 19 | ETHICS FOR ACCOUNTING PROFESSIONALS | BUSI M1040 | BUSI M1040 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles City College | ACCTG 22 | BOOKKEEPING AND ACCOUNTING II | BUSI M10DC | BUSI M1299 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles Harbor College | ACCTG 16 | Tax Accounting II | BUSI M1073 | BUSI M1073 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles Southwest College | ACCTG 25 | Automated Accounting Methods and Procedures | BUSI M1016 | BUSI M1016 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles Trade-Technical College | ACCTG 25 | AUTOMATED ACCOUNTING METHODS AND PROCEDURES | BUSI M1016 | BUSI M1016 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles Valley College | ACCTG 19 | Ethics for Accounting Professionals | BUSI M1040 | BUSI M1040 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Los Angeles Valley College | ACCTG 8 | Income Tax Preparation | BUSI M1346 | BUSI M1346 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Madera College | ACCTG 146 | Income Tax: A Short Course | BUSI M1257 | BUSI M1257 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| MiraCosta College | ACCT 101 | Practical Accounting | BUSI M1084 | BUSI M1084 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| MiraCosta College | ACCT 147 | Ethics, Representation, Practice, and Procedures | BUSI M11HC | BUSI M1501 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Mission College | ACC 051A | Taxation of Individuals | BUSI M1350 | BUSI M1350 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Mission College | ACC 059A | Financial Auditing | BUSI M1129 | BUSI M1129 | Business | 6 | unfold | fold is Business, the move makes it Accounting |
| Moreno Valley College | ACC 67 | U.S. and California Income Tax Preparation | BUSI M1219 | BUSI M1219 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Mt. San Antonio College | BUSA 11 | Fundamentals of Accounting | BUSI M1053 | BUSI M1053 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Mt. San Antonio College | BUSA 58 | Federal Income Tax Law | BUSI M1300 | BUSI M1300 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Mt. San Antonio College | BUSA 61 | Corporations and Partnerships Taxation | BUSI M11AW | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Mt. San Antonio College | BUSA 62 | Accounting Ethics and Leadership | BUSI M1039 | BUSI M1039 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Mt. San Antonio College | BUSA 75 | QuickBooks for Accounting | BUSI M9018 | BUSI M9018 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Norco College | ACC 67 | U.S. and California Income Tax Preparation | BUSI M1219 | BUSI M1219 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Orange Coast College | ACCT A110 | Excel for Accounting and Finance | BUSI M1042 | BUSI M1042 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Orange Coast College | ACCT A119 | Payroll | BUSI M1428 | BUSI M1428 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Palomar College | ACCT 104 | ACCOUNTING SPREADSHEET CONCEPTS | BUSI M10EH | BUSI M1011 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Palomar College | ACCT 105 | INDIVIDUAL INCOME TAXES | BUSI M1344 | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Pasadena City College | ACCT 104C | Individual Taxation | BUSI M11MX | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Pasadena City College | ACCT 114 | Taxation Ethics and Representation | BUSI M11HE | BUSI M1501 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Reedley College | ACCTG 146 | Income Tax-A Short Course | BUSI M1257 | BUSI M1257 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Rio Hondo College | ACCT 204 | Forensic Accounting | BUSI M1051 | BUSI M1051 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Riverside City College | ACC 67 | U.S. and California Income Tax Preparation | BUSI M1219 | BUSI M1219 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 101 | Fundamentals of College Accounting | BUSI M1025 | BUSI M1025 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 103 | Intermediate Accounting - Part I | BUSI M1065 | BUSI M1065 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 104 | Intermediate Accounting - Part II | BUSI M1070 | BUSI M1070 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 123 | Federal and California Individual Income Taxation | BUSI M1218 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 125 | Federal and State Individual Taxation | BUSI M1302 | BUSI M1343 | Business | 12 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 299 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 343 | Computer Spreadsheet Applications for Accounting | BUSI M1011 | BUSI M1011 | Business | 5 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 361 | Ethics, Fraud, and Legal Issues for Accountants | BUSI M1004 | BUSI M1004 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Sacramento City College | ACCT 499 | Experimental Offering in Accounting | BUSI M1044 | BUSI M1044 | Business | 8 | unfold | fold is Business, the move makes it Accounting |
| Saddleback College | ACCT 120 | INTRODUCTION TO FINANCIAL PLANNING | BUSI M1311 | BUSI M1311 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Saddleback College | ACCT 215 | GENERAL ACCOUNTING | BUSI M1054 | BUSI M1054 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Saddleback College | ACCT 217 | PARTNERSHIP AND CORPORATE TAXATION | BUSI M11AR | BUSI M1464 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Saddleback College | ACCT 235 | ENTREPRENEURIAL ACCOUNTING | BUSI M1036 | BUSI M1036 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| San Bernardino Valley College | ACCT 30 | Federal and State Individual Income Taxation | BUSI M11II | BUSI M1505 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| San Diego City College | ACCT 121 | California Income Tax | BUSI M1220 | BUSI M1220 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego City College | ACCT 128B | Payroll | BUSI M1428 | BUSI M1428 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| San Diego City College | ACCT 135 | Principles of Auditing | BUSI M1131 | BUSI M1131 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego City College | ACCT 150 | Computer Accounting Applications | BUSI M1010 | BUSI M1010 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Mesa College | ACCT 121 | California Income Tax | BUSI M1220 | BUSI M1220 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Mesa College | ACCT 135 | Principles of Auditing | BUSI M1131 | BUSI M1131 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Mesa College | ACCT 150 | Computer Accounting Applications | BUSI M1010 | BUSI M1010 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Miramar College | ACCT 121 | California Income Tax | BUSI M1220 | BUSI M1220 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Miramar College | ACCT 135 | Principles of Auditing | BUSI M1131 | BUSI M1131 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Miramar College | ACCT 150 | Computer Accounting Applications | BUSI M1010 | BUSI M1010 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Diego Miramar College | ACCT 211 | Corporate Taxation for Enrolled Agents | BUSI M10JN | BUSI M1464 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| San Jose City College | ACCOUNTING (ACCTG) 101 | Bookkeeping for Small Business | BUSI M1144 | BUSI M1144 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| San Jose City College | ACCOUNTING (ACCTG) 63 | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| San Jose City College | ACCOUNTING (ACCTG) 97 | Introduction to Income Taxes | BUSI M11MU | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 10 | Accounting Procedures | BUSI M1087 | BUSI M1087 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 108 | Tax Practices and Procedures | BUSI M1431 | BUSI M1431 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 113 | Intermediate Income Taxes – Corporations | BUSI M11AV | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 124 | Computerized Income Tax Preparation | BUSI M1247 | BUSI M1247 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 170 | Microsoft Dynamics for Financial Accounting - Core Modules | BUSI M10EM | BUSI M1454 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Ana College | ACCT 171 | Microsoft Dynamics for Financial Accounting - Operations and Analysis | BUSI M10CI | BUSI M1454 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Barbara City College | ACCT 215 | Fundamentals Of Income Tax | BUSI M1315 | BUSI M1315 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Santa Barbara City College | ACCT 280 | Accounting Ethics and Leadership | BUSI M1039 | BUSI M1039 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 15 | Individual Income Taxes | BUSI M1344 | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 16 | Taxation of Corporations, Partnerships, Estates and Trusts | BUSI M1255 | BUSI M1255 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 17 | Income Tax Preparation (CTEC-Approved) | BUSI M10MB | BUSI M1346 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 21 | Business Bookkeeping | BUSI M10OX | BUSI M1144 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 22 | Advanced Bookkeeping | BUSI M10IG | BUSI M1461 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 45 | Individual Financial Planning | BUSI M1310 | BUSI M1310 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Santa Monica College | ACCTG 50 | ERP System: Introduction to Accounting | BUSI M10EW | BUSI M1458 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Shasta College | ACCT 194 | Income Tax | BUSI M1349 | BUSI M1349 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Skyline College | ACTG 100 | Accounting Procedures | BUSI M1087 | BUSI M1087 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Skyline College | ACTG 171 | Individual Income Taxes | BUSI M1344 | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Skyline College | ACTG 172 | Business Income Taxes | BUSI M10UB | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Solano Community College | ACCT 176 | Intermediate Accounting | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Southwestern College | ACCT 105 | INTERMEDIATE ACCOUNTING | BUSI M1076 | BUSI M1076 | Business | 14 | unfold | fold is Business, the move makes it Accounting |
| Southwestern College | ACCT 7 | BASIC BUSINESS BOOKKEEPING | BUSI M10NH | BUSI M1144 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Ventura College | ACCT V02 | Income Tax Fundamentals | BUSI M11KD | BUSI M1315 | Business | 4 | unfold | fold is Business, the move makes it Accounting |
| Ventura College | ACCT V09 | Ethics for Business and Accounting | BUSI M1022 | BUSI M1022 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| West Los Angeles College | ACCTG 25 | Automated Accounting Methods and Procedures | BUSI M1016 | BUSI M1016 | Business | 3 | unfold | fold is Business, the move makes it Accounting |
| Woodland Community College | ACCT 50 | General Accounting | BUSI M1054 | BUSI M1054 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Woodland Community College | ACCT 6 | Individual Income Taxes-Federal/State | BUSI M11IK | BUSI M1344 | Business | 10 | unfold | fold is Business, the move makes it Accounting |
| Woodland Community College | ACCT 9 | Business Payroll Procedures | BUSI M1206 | BUSI M1206 | Business | 2 | unfold | fold is Business, the move makes it Accounting |
| Yuba College | ACCT 10 | General Accounting | BUSI M1054 | BUSI M1054 | Business | 7 | unfold | fold is Business, the move makes it Accounting |
| Yuba College | ACCT 9 | Business Payroll Procedures | BUSI M1206 | BUSI M1206 | Business | 2 | unfold | fold is Business, the move makes it Accounting |

## Unfold operations

| Op | Id | New id | How | Courses |
|---|---|---|---|---|
| whole fold move | BUSI M1004 | ACCT M1110 | gap-filled | American River College ACCT 361; Folsom Lake College ACCT 361; Sacramento City College ACCT 361 |
| whole fold move | BUSI M1011 | ACCT M1111 | gap-filled | American River College ACCT 343; Sacramento City College ACCT 343 |
| whole fold move | BUSI M10EH | ACCT M10GG | gap-filled | Palomar College ACCT 104 |
| whole fold move | BUSI M10GH | ACCT M10GH | kept number | Cerritos College ACCT 134 |
| whole fold move | BUSI M10HB | ACCT M10HB | kept number | Long Beach City College ACCTG 229 |
| whole fold move | BUSI M1016 | ACCT M1112 | gap-filled | Los Angeles Southwest College ACCTG 25; Los Angeles Trade-Technical College ACCTG 25; West Los Angeles College ACCTG 25 |
| whole fold move | BUSI M1025 | ACCT M1113 | gap-filled | American River College ACCT 101; Cosumnes River College ACCT 101; Sacramento City College ACCT 101 |
| whole fold move | BUSI M1039 | ACCT M1114 | gap-filled | Mt. San Antonio College BUSA 62; Santa Barbara City College ACCT 280 |
| whole fold move | BUSI M1040 | ACCT M1115 | gap-filled | East Los Angeles College ACCTG 19; Los Angeles City College ACCTG 19; Los Angeles Valley College ACCTG 19 |
| whole fold move | BUSI M1042 | ACCT M1116 | gap-filled | Golden West College ACCT G105; Orange Coast College ACCT A110 |
| whole fold move | BUSI M1044 | ACCT M1117 | gap-filled | American River College ACCT 299; American River College ACCT 499; Cosumnes River College ACCT 299; Cosumnes River College ACCT 499; Folsom Lake College ACCT 299; Folsom Lake College ACCT 499; Sacramento City College ACCT 299; Sacramento City College ACCT 499 |
| whole fold move | BUSI M1061 | ACCT M1118 | gap-filled | Foothill College ACTG 01CH; Glendale Community College ACCTG 102H |
| whole fold move | BUSI M1063 | ACCT M1119 | gap-filled | College of the Desert BUAC 4; Copper Mountain College ACCT 4 |
| whole fold move | BUSI M1065 | ACCT M1120 | gap-filled | American River College ACCT 103; Cosumnes River College ACCT 103; Sacramento City College ACCT 103 |
| whole fold move | BUSI M1070 | ACCT M1121 | gap-filled | American River College ACCT 104; Cosumnes River College ACCT 104; Sacramento City College ACCT 104 |
| whole fold move | BUSI M1073 | ACCT M1122 | gap-filled | College of the Desert BUAC 5; East Los Angeles College ACCTG 16; Los Angeles City College ACCTG 16; Los Angeles Harbor College ACCTG 16 |
| whole fold move | BUSI M1087 | ACCT M1123 | gap-filled | Cañada College ACTG 100; College of San Mateo ACTG 100; Santa Ana College ACCT 10; Skyline College ACTG 100 |
| whole fold move | BUSI M1130 | ACCT M1130 | kept number | Cerritos College ACCT 270; Coastline Community College ACCT C118 |
| whole fold move | BUSI M1131 | ACCT M1131 | kept number | Fresno City College ACCTG 54A; San Diego City College ACCT 135; San Diego Mesa College ACCT 135; San Diego Miramar College ACCT 135 |
| whole fold move | BUSI M10NH | ACCT M10NH | kept number | Southwestern College ACCT 7 |
| whole fold move | BUSI M10OX | ACCT M10OX | kept number | Santa Monica College ACCTG 21 |
| whole fold move | BUSI M1144 | ACCT M1144 | kept number | Evergreen Valley College ACCTG 101; San Jose City College ACCOUNTING (ACCTG) 101 |
| whole fold move | BUSI M1206 | ACCT M1206 | kept number | Woodland Community College ACCT 9; Yuba College ACCT 9 |
| whole fold move | BUSI M1220 | ACCT M1220 | kept number | City College of San Francisco ACCT 59B; San Diego City College ACCT 121; San Diego Mesa College ACCT 121; San Diego Miramar College ACCT 121 |
| whole fold move | BUSI M10DF | ACCT M10GI | gap-filled | Copper Mountain College ACCT 5 |
| whole fold move | BUSI M10DG | ACCT M10GJ | gap-filled | Clovis Community College ACCTG 62 |
| whole fold move | BUSI M1332 | ACCT M1332 | kept number |  |
| whole fold move | BUSI M10IL | ACCT M10IL | kept number | Evergreen Valley College ACCTG 096C |
| whole fold move | BUSI M10TC | ACCT M10TC | kept number | Irvine Valley College ACCT 207 |
| whole fold move | BUSI M11IL | ACCT M11IL | kept number | Irvine Valley College ACCT 206A |
| whole fold move | BUSI M11IR | ACCT M11IR | kept number | Crafton Hills College ACCT 32 |
| whole fold move | BUSI M11MX | ACCT M11MX | kept number | Pasadena City College ACCT 104C |
| whole fold move | BUSI M1218 | ACCT M1218 | kept number | American River College ACCT 123; Sacramento City College ACCT 123 |
| whole fold move | BUSI M1302 | ACCT M1302 | kept number | American River College ACCT 125; Cosumnes River College ACCT 125; Sacramento City College ACCT 125 |
| whole fold move | BUSI M1343 | ACCT M1343 | kept number | De Anza College ACCT 67; Golden West College ACCT G111 |
| whole fold move | BUSI M10UB | ACCT M10UB | kept number | Skyline College ACTG 172 |
| whole fold move | BUSI M11AT | ACCT M11AT | kept number | Evergreen Valley College ACCTG 096A |
| whole fold move | BUSI M11AU | ACCT M11AU | kept number | Cabrillo College ACCT 54B |
| whole fold move | BUSI M11AV | ACCT M11AV | kept number | Santa Ana College ACCT 113 |
| whole fold move | BUSI M11IK | ACCT M11IK | kept number | Woodland Community College ACCT 6 |
| whole fold move | BUSI M11IP | ACCT M11IP | kept number | Evergreen Valley College ACCTG 096B |
| whole fold move | BUSI M11MU | ACCT M11MU | kept number | San Jose City College ACCOUNTING (ACCTG) 97 |
| whole fold move | BUSI M1344 | ACCT M1344 | kept number | Palomar College ACCT 105; Santa Monica College ACCTG 15; Skyline College ACTG 171 |
| whole fold move | BUSI M1345 | ACCT M1345 | kept number | Antelope Valley College ACCT 131; Evergreen Valley College ACCTG 97 |
| whole fold move | BUSI M10MB | ACCT M10MB | kept number | Santa Monica College ACCTG 17 |
| whole fold move | BUSI M1346 | ACCT M1346 | kept number | Butte College ACCT 105; Los Angeles Valley College ACCTG 8 |
| whole fold move | BUSI M1428 | ACCT M1428 | kept number | Orange Coast College ACCT A119; San Diego City College ACCT 128B |
| whole fold move | BUSI M10AR | ACCT M10GK | gap-filled | Allan Hancock College ACCT 318 |
| whole fold move | BUSI M10PA | ACCT M10PA | kept number | Antelope Valley College ACCT 113 |
| whole fold move | BUSI M1446 | ACCT M1446 | kept number |  |
| whole fold move | BUSI M10AY | ACCT M10GL | gap-filled | Coastline Community College ACCT C114 |
| whole fold move | BUSI M10GI | ACCT M10GM | gap-filled | Foothill College ACTG 051C |
| whole fold move | BUSI M1448 | ACCT M1448 | kept number |  |
| whole fold move | BUSI M10CI | ACCT M10GN | gap-filled | Santa Ana College ACCT 171 |
| whole fold move | BUSI M10EM | ACCT M10GO | gap-filled | Santa Ana College ACCT 170 |
| whole fold move | BUSI M1454 | ACCT M1454 | kept number |  |
| whole fold move | BUSI M10HM | ACCT M10HM | kept number | Golden West College ACCT G215 |
| whole fold move | BUSI M11AK | ACCT M11AK | kept number | Irvine Valley College ACCT 275A |
| whole fold move | BUSI M1460 | ACCT M1460 | kept number |  |
| whole fold move | BUSI M10JN | ACCT M10JN | kept number | San Diego Miramar College ACCT 211 |
| whole fold move | BUSI M11AR | ACCT M11AR | kept number | Saddleback College ACCT 217 |
| whole fold move | BUSI M11AS | ACCT M11AS | kept number | Fullerton College ACCT 222 F |
| whole fold move | BUSI M1464 | ACCT M1464 | kept number |  |
| whole fold move | BUSI M10TZ | ACCT M10TZ | kept number | Fullerton College ACCT 113 F |
| whole fold move | BUSI M11MW | ACCT M11MW | kept number | Fullerton College ACCT 112 F |
| whole fold move | BUSI M11ST | ACCT M11ST | kept number | College of San Mateo ACTG 665MR |
| whole fold move | BUSI M1482 | ACCT M1482 | kept number |  |
| whole fold move | BUSI M11HC | ACCT M11HC | kept number | MiraCosta College ACCT 147 |
| whole fold move | BUSI M11HE | ACCT M11HE | kept number | Pasadena City College ACCT 114 |
| whole fold move | BUSI M1501 | ACCT M1501 | kept number |  |
| whole fold move | BUSI M11II | ACCT M11II | kept number | San Bernardino Valley College ACCT 30 |
| whole fold move | BUSI M11IJ | ACCT M11IJ | kept number | Irvine Valley College ACCT 206 |
| whole fold move | BUSI M1505 | ACCT M1505 | kept number |  |
| whole fold move | BUSI M11HA | ACCT M11HA | kept number | College of San Mateo ACTG 665MW |
| whole fold move | BUSI M11OW | ACCT M11OW | kept number | College of San Mateo ACTG 261 |
| whole fold move | BUSI M1513 | ACCT M1513 | kept number |  |
| split | BUSI M1007 | ACCT M1124 | gap-filled | De Anza College ACCT 90 |
| split | BUSI M1010 | ACCT M1125 | gap-filled | San Diego City College ACCT 150; San Diego Mesa College ACCT 150; San Diego Miramar College ACCT 150 |
| split | BUSI M1018 | ACCT M1126 | gap-filled | De Anza College ACCT 105 |
| split | BUSI M1022 | ACCT M1127 | gap-filled | Ventura College ACCT V09 |
| split | BUSI M1036 | ACCT M1128 | gap-filled | Saddleback College ACCT 235 |
| split | BUSI M1051 | ACCT M1129 | gap-filled | Fresno City College ACCTG 61; Fullerton College ACCT 250 F; Rio Hondo College ACCT 204 |
| split | BUSI M1052 | ACCT M1132 | gap-filled | Golden West College ACCT G220 |
| split | BUSI M1053 | ACCT M1133 | gap-filled | Mt. San Antonio College BUSA 11 |
| split | BUSI M1054 | ACCT M1134 | gap-filled | Saddleback College ACCT 215; Woodland Community College ACCT 50; Yuba College ACCT 10 |
| split | BUSI M1076 | ACCT M1135 | gap-filled | City College of San Francisco ACCT 52; Evergreen Valley College ACCTG 63; Fresno City College ACCTG 51; Fullerton College ACCT 201AF; Fullerton College ACCT 201BF; San Jose City College ACCOUNTING (ACCTG) 63; Solano Community College ACCT 176; Southwestern College ACCT 105 |
| split | BUSI M1078 | ACCT M1136 | gap-filled | Crafton Hills College ACCT 209 |
| split | BUSI M1084 | ACCT M1137 | gap-filled | Imperial Valley College ACCT 99; MiraCosta College ACCT 101 |
| split | BUSI M1089 | ACCT M1138 | gap-filled | Glendale Community College ACCTG 120 |
| whole move | BUSI M10DC | ACCT M10GP | gap-filled | Los Angeles City College ACCTG 22 |
| whole move | BUSI M10DT | ACCT M10GQ | gap-filled | Copper Mountain College BUAC 10 |
| whole move | BUSI M10DU | ACCT M10GR | gap-filled | Golden West College ACCT G163 |
| whole move | BUSI M10EL | ACCT M10GS | gap-filled | College of San Mateo ACTG 242 |
| whole move | BUSI M10EQ | ACCT M10GT | gap-filled | Clovis Community College ACCTG 10 |
| whole move | BUSI M10ER | ACCT M10GU | gap-filled | College of San Mateo ACTG 106 |
| whole move | BUSI M10EW | ACCT M10GV | gap-filled | Santa Monica College ACCTG 50 |
| whole move | BUSI M10HD | ACCT M10HD | kept number | Cerritos College ACCT 61 |
| whole move | BUSI M10IG | ACCT M10IG | kept number | Santa Monica College ACCTG 22 |
| whole move | BUSI M10IT | ACCT M10IT | kept number | Coastline Community College ACCT C111 |
| whole move | BUSI M10JK | ACCT M10JK | kept number | Clovis Community College ACCTG 63 |
| whole move | BUSI M10MP | ACCT M10MP | kept number | Irvine Valley College ACCT 275B |
| split | BUSI M1101 | ACCT M1139 | gap-filled | College of San Mateo ACTG 176 |
| split | BUSI M1106 | ACCT M1140 | gap-filled | Irvine Valley College ACCT 253 |
| split | BUSI M1112 | ACCT M1141 | gap-filled | Fullerton College ACCT 204 F; Golden West College ACCT G250 |
| split | BUSI M1115 | ACCT M1142 | gap-filled | Irvine Valley College ACCT 52 |
| split | BUSI M1116 | ACCT M1143 | gap-filled | Irvine Valley College ACCT 254 |
| split | BUSI M1129 | ACCT M1145 | gap-filled | Mission College ACC 059A |
| whole move | BUSI M11AW | ACCT M11AW | kept number | Mt. San Antonio College BUSA 61 |
| whole move | BUSI M11GR | ACCT M11GR | kept number | College of San Mateo ACTG 265 |
| whole move | BUSI M11GT | ACCT M11GT | kept number | College of San Mateo ACTG 183 |
| whole move | BUSI M11GV | ACCT M11GV | kept number | Cabrillo College ACCT 54C |
| whole move | BUSI M11KD | ACCT M11KD | kept number | Ventura College ACCT V02 |
| whole move | BUSI M11MZ | ACCT M11MZ | kept number | College of San Mateo ACTG 181 |
| whole move | BUSI M11SV | ACCT M11SV | kept number | Coastline Community College ACCT C108 |
| split | BUSI M1219 | ACCT M1219 | kept number | Moreno Valley College ACC 67; Norco College ACC 67; Riverside City College ACC 67 |
| split | BUSI M1224 | ACCT M1224 | kept number | Irvine Valley College ACCT 212.3 |
| split | BUSI M1247 | ACCT M1247 | kept number | Santa Ana College ACCT 124 |
| split | BUSI M1255 | ACCT M1255 | kept number | American River College ACCT 128; Cosumnes River College ACCT 128; Santa Monica College ACCTG 16 |
| split | BUSI M1257 | ACCT M1257 | kept number | Clovis Community College ACCTG 146; Madera College ACCTG 146; Reedley College ACCTG 146 |
| split | BUSI M1295 | ACCT M1295 | kept number | Gavilan College ACCT 121 |
| split | BUSI M1300 | ACCT M1300 | kept number | Mt. San Antonio College BUSA 58 |
| split | BUSI M1310 | ACCT M1310 | kept number | Santa Monica College ACCTG 45 |
| split | BUSI M1311 | ACCT M1311 | kept number | Saddleback College ACCT 120 |
| split | BUSI M1315 | ACCT M1315 | kept number | Santa Barbara City College ACCT 215 |
| split | BUSI M1335 | ACCT M1335 | kept number | Irvine Valley College ACCT 112.1 |
| split | BUSI M1341 | ACCT M1341 | kept number | Irvine Valley College ACCT 112.2 |
| split | BUSI M1349 | ACCT M1349 | kept number | Shasta College ACCT 194 |
| split | BUSI M1350 | ACCT M1350 | kept number | Mission College ACC 051A |
| split | BUSI M1431 | ACCT M1431 | kept number | Irvine Valley College ACCT 208; Santa Ana College ACCT 108 |
| split | BUSI M9015 | ACCT M9015 | kept number | De Anza College ACCT 87AI |
| split | BUSI M9018 | ACCT M9018 | kept number | Mt. San Antonio College BUSA 75 |

## Folds the unfold touches

| Root | Before | After | Fate | Articulations | Curation fields |
|---|---:|---:|---|---:|---|
| BUSI M1004 | 3 | 0 | moved whole | 0 |  |
| BUSI M1007 | 2 | 1 | left smaller | 0 |  |
| BUSI M1010 | 4 | 1 | left smaller | 0 |  |
| BUSI M1011 | 5 | 0 | moved whole | 0 | unified_title |
| BUSI M1016 | 3 | 0 | moved whole | 0 |  |
| BUSI M1018 | 2 | 1 | left smaller | 0 |  |
| BUSI M1022 | 2 | 1 | left smaller | 0 |  |
| BUSI M1025 | 3 | 0 | moved whole | 0 |  |
| BUSI M1036 | 2 | 1 | left smaller | 0 |  |
| BUSI M1039 | 2 | 0 | moved whole | 0 |  |
| BUSI M1040 | 3 | 0 | moved whole | 0 |  |
| BUSI M1042 | 2 | 0 | moved whole | 0 |  |
| BUSI M1044 | 8 | 0 | moved whole | 0 |  |
| BUSI M1051 | 5 | 1 | left smaller | 0 | unified_title |
| BUSI M1053 | 2 | 1 | left smaller | 0 |  |
| BUSI M1054 | 7 | 4 | left smaller | 1 |  |
| BUSI M1061 | 2 | 0 | moved whole | 0 | honors_of |
| BUSI M1063 | 2 | 0 | moved whole | 1 |  |
| BUSI M1065 | 3 | 0 | moved whole | 0 |  |
| BUSI M1070 | 3 | 0 | moved whole | 0 |  |
| BUSI M1073 | 4 | 0 | moved whole | 0 |  |
| BUSI M1076 | 14 | 6 | left smaller | 0 |  |
| BUSI M1078 | 2 | 1 | left smaller | 0 |  |
| BUSI M1084 | 3 | 1 | left smaller | 0 |  |
| BUSI M1087 | 4 | 0 | moved whole | 0 |  |
| BUSI M1089 | 2 | 1 | left smaller | 0 |  |
| BUSI M1101 | 5 | 3 | left smaller | 0 | unified_title |
| BUSI M1106 | 2 | 1 | left smaller | 0 |  |
| BUSI M1115 | 3 | 2 | left smaller | 0 |  |
| BUSI M1129 | 6 | 2 | left smaller | 0 | unified_title |
| BUSI M1130 | 2 | 0 | moved whole | 0 |  |
| BUSI M1131 | 4 | 0 | moved whole | 0 |  |
| BUSI M1144 | 4 | 0 | moved whole | 0 | unified_title |
| BUSI M1206 | 2 | 0 | moved whole | 0 |  |
| BUSI M1219 | 4 | 1 | left smaller | 2 |  |
| BUSI M1220 | 4 | 0 | moved whole | 0 |  |
| BUSI M1224 | 2 | 1 | left smaller | 0 |  |
| BUSI M1247 | 2 | 1 | left smaller | 0 |  |
| BUSI M1255 | 7 | 1 | left smaller | 0 | unified_title |
| BUSI M1257 | 4 | 1 | left smaller | 0 |  |
| BUSI M1295 | 2 | 1 | left smaller | 0 |  |
| BUSI M1299 | 3 | 2 | left smaller | 0 | unified_title |
| BUSI M1300 | 2 | 1 | left smaller | 0 | discipline |
| BUSI M1310 | 2 | 1 | left smaller | 0 |  |
| BUSI M1311 | 2 | 1 | left smaller | 0 |  |
| BUSI M1315 | 4 | 2 | left smaller | 0 | unified_title |
| BUSI M1332 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1335 | 3 | 2 | left smaller | 0 |  |
| BUSI M1341 | 3 | 2 | left smaller | 0 |  |
| BUSI M1343 | 12 | 0 | moved whole | 0 | unified_title |
| BUSI M1344 | 10 | 0 | moved whole | 0 | unified_title |
| BUSI M1345 | 2 | 0 | moved whole | 0 |  |
| BUSI M1346 | 3 | 0 | moved whole | 0 | unified_title |
| BUSI M1349 | 2 | 1 | left smaller | 0 |  |
| BUSI M1350 | 3 | 1 | left smaller | 1 | unified_title |
| BUSI M1428 | 2 | 0 | moved whole | 0 |  |
| BUSI M1431 | 3 | 1 | left smaller | 0 |  |
| BUSI M1446 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1448 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1453 | 2 | 1 | left smaller | 0 | unified_title |
| BUSI M1454 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1455 | 4 | 2 | left smaller | 0 | unified_title |
| BUSI M1456 | 2 | 1 | left smaller | 0 | unified_title |
| BUSI M1457 | 3 | 1 | left smaller | 0 | unified_title |
| BUSI M1458 | 2 | 1 | left smaller | 0 | unified_title |
| BUSI M1460 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1461 | 2 | 1 | left smaller | 0 | unified_title |
| BUSI M1464 | 3 | 0 | moved whole | 0 | unified_title |
| BUSI M1482 | 3 | 0 | moved whole | 0 | unified_title |
| BUSI M1501 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1505 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1513 | 2 | 0 | moved whole | 0 | unified_title |
| BUSI M1521 | 3 | 1 | left smaller | 0 | unified_title |
| BUSI M9015 | 2 | 1 | left smaller | 0 |  |
| BUSI M9018 | 4 | 3 | left smaller | 0 | unified_title |
| ITIS M1295 | 16 | 15 | left smaller | 0 | unified_title |
| REAL M1052 | 6 | 5 | left smaller | 0 | unified_title |

## The apply (follow-up PR), in one cron window

1. Run `fresh_read.sql` and save the value; the apply refuses when a live row differs from the overlay.
2. Drop the merge pointers listed in plan.json (a migration with a backup of each row), re-key the whole moves, write the splits' new records, and stamp `awaiting_remint` on each pulled course's record.
3. Register alias_map.json in kb/alias_chain.py ALIAS_MAPS in the same commit; run kb/_post_apply_chain.py (promotions re-key) and the era-keyed flag builders; re-key kb_curation with supabase-rekey.yml.
4. Rebuild #coci-lookup and the re-mint blast radius after the merge.
