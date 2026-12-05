# Credential Rename Dry-Run — 2026-12-05

Generated: `2026-12-05T03:16:41Z`

**Mode B preview** — projects `unified_title_override` curator entries from `kb/credential_review_overlay.json` onto the post-rename state of the three credential-identity files (`unified_titles.json`, `credentials.json`, `coci_articulations.json`). Reports collisions + downstream impact. **Does NOT apply.** Apply is Cred-Ref PR-5b/1, manual workflow_dispatch.

## Apply gates

| Gate | Description | Status |
|---|---|---|
| V1 | No two renames target the same new name | PASS ✓ |
| V2 | Every source unified_title exists somewhere | PASS ✓ |
| V3 | No CLEAN rename target collides with an existing credentials.json key | PASS ✓ |
| — | Queued collisions (non-blocking — wait for a curator decision) | 0 |
| **Apply safe** | V1–V3 pass + at least one clean rename or confirmed merge (queued collisions don't block) | **YES — PR-5b/1 can dispatch** |

## Confirmed merges (would FOLD on apply — PR-5b/2)

| Old unified_title | ⇒ folds into | Records folding | Already on target | raw_titles | articulations |
|---|---|---:|---:|---:|---:|
| `Adobe Photoshop Basics` | ⇒ `Adobe Photoshop 1` | 1 | 1 | 1 | 0 |
| `Agriculture Accounting` | ⇒ `Agricultural Accounting` | 1 | 1 | 1 | 0 |
| `Agriculture Safety` | ⇒ `Agricultural Safety` | 1 | 1 | 1 | 0 |
| `Applications of 2D CAD` | ⇒ `2D CAD 1` | 1 | 1 | 1 | 0 |
| `Automotive Service and Introduction` | ⇒ `Introduction to Automotive Service` | 2 | 1 | 2 | 2 |
| `Automotive Suspension, Steering and Alignment` | ⇒ `Automotive Suspension, Steering and Alignment Systems` | 2 | 2 | 1 | 0 |
| `Automotive Technology (AUTO INT)` | ⇒ `Introduction to Automotive Technology` | 1 | 1 | 1 | 0 |
| `Basic Automotive Electrical System Fundamentals` | ⇒ `Basic Automotive Systems` | 1 | 2 | 1 | 1 |
| `Blueprint Reading` | ⇒ `Blueprint Reading 1` | 1 | 2 | 2 | 2 |
| `CPR for Healthcare Providers (BLS)` | ⇒ `CPR for Healthcare Providers` | 1 | 1 | 1 | 1 |
| `California Residential Code Certification` | ⇒ `California Residential Code` | 1 | 1 | 1 | 0 |
| `Computer Information Systems (Generic)` | ⇒ `Computer Information Systems` | 1 | 1 | 2 | 4 |
| `Computer Networks` | ⇒ `Computer Network Fundamentals` | 1 | 2 | 1 | 0 |
| `Database Server Administration (JST Military Credit)` | ⇒ `Database Server Administration` | 1 | 1 | 1 | 1 |
| `EMT Certification` | ⇒ `Emergency Medical Technician` | 3 | 7 | 32 | 57 |
| `Emergency Medical Responder (EMR) Certification` | ⇒ `Emergency Medical Responder` | 1 | 13 | 1 | 1 |
| `Emergency Medical Technician Basic` | ⇒ `Emergency Medical Technician` | 1 | 7 | 1 | 0 |
| `Emergency Medical Technician Preparation (EMT Prep)` | ⇒ `Emergency Medical Technician Preparation` | 1 | 1 | 1 | 0 |
| `Engineering Design and CAD` | ⇒ `Engineering Design Graphics` | 1 | 1 | 1 | 1 |
| `Engineering Design and Development` | ⇒ `Engineering Design Graphics` | 1 | 1 | 1 | 0 |
| `Engineering Drawing` | ⇒ `Engineering Design Graphics` | 1 | 1 | 1 | 0 |
| `Engineering Graphics` | ⇒ `Engineering Design Graphics` | 1 | 1 | 1 | 0 |
| `Ethical Leadership in the Classroom` | ⇒ `CAL FIRE Ethical Leadership in the Classroom` | 1 | 1 | 1 | 1 |
| `Exercise for Fitness (Military)` | ⇒ `Exercise for Fitness` | 2 | 1 | 1 | 1 |
| `Figure Drawing` | ⇒ `Figure Drawing 1` | 1 | 1 | 1 | 0 |
| `Fire Hydraulics` | ⇒ `Fire Hydraulics and Water Supply` | 1 | 1 | 1 | 0 |
| `Fire Inspector I` | ⇒ `Fire Inspector 1` | 1 | 4 | 2 | 0 |
| `Fire Instructor II` | ⇒ `Fire Instructor 2` | 1 | 2 | 1 | 1 |
| `Fire Officer II` | ⇒ `Fire Officer 2` | 1 | 1 | 1 | 0 |
| `Fire Protect Equipment and Systems` | ⇒ `Fire Protection Equipment and Systems` | 1 | 2 | 1 | 0 |
| `Firefighter I` | ⇒ `Firefighter 1` | 1 | 1 | 2 | 3 |
| `Firefighter I Academy` | ⇒ `Firefighter 1 Academy` | 1 | 1 | 1 | 1 |
| `Firefighter II` | ⇒ `Firefighter 2` | 1 | 1 | 2 | 1 |
| `Fundamentals of Nursing` | ⇒ `Nursing Fundamentals` | 1 | 1 | 1 | 1 |
| `Growth and Development of the Child` | ⇒ `Child Growth and Development` | 1 | 1 | 1 | 1 |
| `History of the United States to 1877` | ⇒ `United States History to 1877` | 1 | 1 | 2 | 2 |
| `Human Anatomy & Physiology Iii` | ⇒ `Human Anatomy and Physiology 3` | 1 | 1 | 1 | 0 |
| `Internship in Computer Science Discussion` | ⇒ `Internship in Computer Science` | 1 | 1 | 1 | 0 |
| `Introduction to Gas Tungsten Arc Welding (GTAW)` | ⇒ `Introduction to Gas Tungsten Arc Welding` | 1 | 1 | 1 | 2 |
| `Microsoft Certified: Azure Administrator Associate` | ⇒ `Microsoft Certified: Azure Administrator Associate (AZ-104)` | 1 | 1 | 1 | 0 |
| `Microsoft Excel Beginning` | ⇒ `Microsoft Excel 1` | 1 | 2 | 1 | 1 |
| `Microsoft Office Specialist (generic)` | ⇒ `Microsoft Office Specialist` | 1 | 1 | 1 | 1 |
| `Microsoft Word Beginning` | ⇒ `Microsoft Word 1` | 1 | 1 | 1 | 1 |
| `Microsoft Word Intermediate` | ⇒ `Microsoft Word 2` | 1 | 1 | 1 | 1 |
| `NCCER Welding Level 2 Certification` | ⇒ `NCCER Welding Level 2` | 1 | 1 | 1 | 0 |
| `OSHA Safety Training (generic)` | ⇒ `OSHA Safety Training` | 1 | 1 | 1 | 1 |
| `PSYC C1000: Introduction to Psychology` | ⇒ `Introduction to Psychology` | 1 | 1 | 1 | 0 |
| `Personal Health and Wellness (Military)` | ⇒ `Personal Health and Wellness` | 2 | 1 | 1 | 1 |
| `Personal Training Certification` | ⇒ `Personal Training` | 3 | 1 | 1 | 1 |
| `Principles of Management` | ⇒ `Principles of Management Leadership` | 2 | 1 | 2 | 1 |
| `Private Pilot Certificate` | ⇒ `FAA Private Pilot Certificate` | 1 | 1 | 1 | 0 |
| `Residential Electrician Certification` | ⇒ `Residential Electrician Journeyman Certificate` | 1 | 1 | 1 | 0 |
| `SFT Fire Inspector 1C` | ⇒ `Fire Inspector 1C` | 1 | 1 | 3 | 4 |
| `SFT Fire Inspector 1D` | ⇒ `Fire Inspector 1D` | 1 | 1 | 1 | 1 |
| `SFT Firefighter 2` | ⇒ `Firefighter 2` | 1 | 1 | 1 | 1 |
| `Sound and Communication Systems Installer Apprenticeship` | ⇒ `IBEW Sound and Communication Systems Installer Apprenticeship` | 1 | 1 | 1 | 6 |
| `Survey of Anatomy and Physiology` | ⇒ `Survey of Human Anatomy and Physiology` | 1 | 6 | 1 | 0 |
| `Welding Level 1` | ⇒ `NCCER Welding Level 1` | 1 | 1 | 1 | 0 |
| `2D Design Beginning` | ⇒ `2D Design 1` | 1 | 1 | 1 | 0 |
| `Air Conditioning Principles` | ⇒ `Air Conditioning 1` | 2 | 1 | 1 | 1 |
| `Brakes (ASE A5)` | ⇒ `Brakes (ASE A5 Standards)` | 1 | 1 | 1 | 0 |
| `Certified Nursing Assistant (CNA)` | ⇒ `Certified Nurse Assistant (CNA)` | 1 | 1 | 1 | 0 |
| `Company Officer 2A: Human Resource Management for Company Officer` | ⇒ `Fire Officer: Company Officer 2A` | 2 | 1 | 1 | 0 |
| `Fire Officer 2A: Human Resource Management` | ⇒ `Fire Officer: Company Officer 2A` | 1 | 1 | 1 | 0 |
| `Fire Officer — Company Officer 2A` | ⇒ `Fire Officer: Company Officer 2A` | 1 | 1 | 1 | 7 |
| `SFT Company Officer 2A` | ⇒ `Fire Officer: Company Officer 2A` | 1 | 1 | 1 | 1 |
| `Company Officer 2B: General Administrative Functions for Company Officers` | ⇒ `Fire Officer: Company Officer 2B` | 1 | 1 | 1 | 0 |
| `Fire Officer — Company Officer 2B` | ⇒ `Fire Officer: Company Officer 2B` | 1 | 1 | 1 | 6 |
| `Fire Officer — Company Officer 2C` | ⇒ `Fire Officer: Company Officer 2C` | 1 | 1 | 2 | 6 |
| `Company Officer 2D: All-Risk Command Operations for Company Officers` | ⇒ `Fire Officer: Company Officer 2D` | 1 | 1 | 1 | 0 |
| `Fire Officer — Company Officer 2D` | ⇒ `Fire Officer: Company Officer 2D` | 1 | 1 | 1 | 5 |
| `Fire Officer — Company Officer 2E` | ⇒ `Fire Officer: Company Officer 2E` | 1 | 1 | 2 | 8 |
| `Creating Accessible Media` | ⇒ `Creating Accessible Materials` | 1 | 1 | 1 | 1 |
| `Investigative Report Writing` | ⇒ `Investigative report writing for public safety personnel` | 2 | 1 | 3 | 1 |
| `Investigative Report Writing for the Public Safety Professional` | ⇒ `Investigative report writing for public safety personnel` | 1 | 1 | 1 | 0 |
| `Report Writing` | ⇒ `Investigative report writing for public safety personnel` | 1 | 1 | 1 | 0 |
| `Report Writing for Peace Officers` | ⇒ `Investigative report writing for public safety personnel` | 2 | 1 | 3 | 0 |
| `Report Writing for Public Safety Personnel` | ⇒ `Investigative report writing for public safety personnel` | 1 | 1 | 1 | 0 |
| `Culinary Fundamentals` | ⇒ `Culinary Arts 1` | 1 | 2 | 2 | 2 |
| `Culinary Fundamentals 1` | ⇒ `Culinary Arts 1` | 1 | 2 | 1 | 0 |
| `ESL - Foundations` | ⇒ `ESL Multiple Skills 1` | 1 | 1 | 2 | 0 |
| `Exploring Culture through Academic Discourse 1` | ⇒ `ESL Exploring Culture through Academic Discourse 1` | 1 | 1 | 1 | 0 |
| `ESL Accelerated Reading and Writing Advanced` | ⇒ `ESL Academic Reading and Writing Advanced` | 1 | 1 | 1 | 0 |
| `ESL Reading and Writing Low Advanced` | ⇒ `ESL Academic Reading and Writing Advanced` | 1 | 1 | 1 | 0 |
| `Engine Repair` | ⇒ `Engine Diagnosis and Repair` | 3 | 1 | 2 | 1 |
| `Engine Performance (ASE A8)` | ⇒ `Engine Performance (ASE A8 Standards)` | 1 | 1 | 1 | 0 |
| `FEMA IS-200 — Incident Command System for Single Resources and Initial Action Incidents` | ⇒ `FEMA IS-200 Basic Incident Command System for Initial Response` | 1 | 1 | 1 | 1 |
| `First Aid, CPR, and AED Certification` | ⇒ `First Aid, CPR, and AED` | 1 | 2 | 2 | 1 |
| `Fundamentals of Public Speaking (JST Military Credit)` | ⇒ `Public Speaking` | 1 | 1 | 1 | 1 |
| `Public Speaking (COMM C1000)` | ⇒ `Public Speaking` | 1 | 1 | 1 | 0 |
| `Heating and Air Conditioning (ASE A7)` | ⇒ `Heating and Air Conditioning (ASE A7 Standards)` | 1 | 1 | 1 | 0 |
| `S-290 — Intermediate Wildland Fire Behavior` | ⇒ `Intermediate Wildland Fire Behavior (S-290)` | 1 | 1 | 1 | 1 |
| `Ironworker Apprenticeship — Reinforcing, Period 2` | ⇒ `Ironworker Apprenticeship: Reinforcing, Period 2` | 2 | 1 | 1 | 0 |
| `S-190 Introduction to Wildland Fire Behavior` | ⇒ `Introduction to Wildland Fire Behavior (S-190)` | 1 | 1 | 2 | 1 |
| `Wildland Fire Behavior (S-190)` | ⇒ `Introduction to Wildland Fire Behavior (S-190)` | 1 | 1 | 1 | 0 |
| `Wildland Fire Certifications (C-190, C-290, ICS-100, ICS-700)` | ⇒ `NWCG Wildland Fire Certifications (S-190/S-290/ICS-100/ICS-700 Bundle)` | 1 | 1 | 2 | 1 |
| `Suspension and Steering (ASE A4)` | ⇒ `Suspension and Steering (ASE A4 Standards)` | 1 | 1 | 1 | 0 |

## Held: folds into a family title

- `ASE Certification (any A1–A8)` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Automobile Technician` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Automobile Technician (A1–A8) or L3` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags
- `ASE Master Medium/Heavy Truck Technician (T1–T8)` (merge) into `ASE Certificate Bundles`: held: the target is a family title; these rows become family tags

## Held: saved folds on a title that holds no exhibit

- `ASE A2 + A3 + A6 — Transmission, Drive Train, and Electrical` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE A2+A3 — Automatic Transmission and Manual Drive Train (combined)` (rename) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE A8 + L1 — Engine Performance and Advanced Engine Performance` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE A9 + L2 — Light Vehicle Diesel and Medium/Heavy Diesel Advanced` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — A1, A6, A8, L1` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — A2, A3, A6` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — A4, A5` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — A4, A5, A6` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — A6, A8, L1` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — L2, T8, SP/2 HD` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T2, T5, T7, T8 + MACS/609` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T2, T6, T8 + Snap-on 604` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T2, T8` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T3, T4, T5, T8` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T3, T8, SP/2 HD` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T4, T8, SP/2 HD` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T5, T8` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T5, T8, SP/2 HD` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T6, L2 + Cummins ISX + SP/2 HD` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T6, T8 + Snap-on 604` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Bundle — T7, T8 + MACS/609` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE G1 + ALI Lift It Right Bundle` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE L1 + L2 — Advanced Engine Performance and Electronic Diesel Engine Diagnosis` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `ASE Master Automobile Technician (A1–A8 + L1)` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Advanced Electrical and Electronic Systems` (merge) into `ASE Certificate Bundles`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Automotive Air Conditioner` (rename) into `Heating and Air Conditioning (ASE A7 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Automotive Braking Systems` (rename) into `Brakes (ASE A5 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Automotive Electrical/Electronics 1 (ASE A6 Electrical/Electronic Systems)` (rename) into `Electrical/Electronic Systems 1 (ASE A6 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Automotive Electrical/Electronics 2 (ASE A6 Electrical/Electronic Systems)` (rename) into `Electrical/Electronic Systems 2 (ASE A6 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Engine Performance 1 (ASE A8 Engine Performance)` (merge) into `Engine Performance (ASE A8 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Engine Performance 2 (ASE A8 Engine Performance)` (rename) into `Engine Performance 2 (ASE A8 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing
- `Heating and Air Conditioning` (merge) into `Heating and Air Conditioning (ASE A7 standards)`: held: the title holds no exhibit, so its saved rows stay in place and do nothing

## Ruled on a decision sheet (kb/cred_rename_plans/)

- `Beginning/Intermediate Jazz Dance` (rename) into `Beginning and Intermediate Jazz Dance`, plan slash-to-and-2026-11-18
- `Basic CNC Machining/Mill` (rename) into `Basic CNC Machining and Mill`, plan slash-to-and-2026-11-18
- `CNC Operator/Programmer 1` (rename) into `CNC Operator and Programmer 1`, plan slash-to-and-2026-11-18
- `CNC Operator/Programmer 2` (rename) into `CNC Operator and Programmer 2`, plan slash-to-and-2026-11-18
- `Agriculture Accounting` (merge) into `Agricultural Accounting`, plan exhibit-common-titles-2026-12-04
- `Agriculture Safety` (merge) into `Agricultural Safety`, plan exhibit-common-titles-2026-12-04
- `Ethical Leadership in the Classroom` (merge) into `CAL FIRE Ethical Leadership in the Classroom`, plan exhibit-common-titles-2026-12-04
- `California Residential Code Certification` (merge) into `California Residential Code`, plan exhibit-common-titles-2026-12-04
- `Certified Nurse Assistant (CNA) Certification` (merge) into `Certified Nurse Assistant (CNA)`, plan exhibit-common-titles-2026-12-04
- `Certified Nursing Assistant (CNA)` (merge) into `Certified Nurse Assistant (CNA)`, plan exhibit-common-titles-2026-12-04
- `Growth and Development of the Child` (merge) into `Child Growth and Development`, plan exhibit-common-titles-2026-12-04
- `Computer Information Systems (Generic)` (merge) into `Computer Information Systems`, plan exhibit-common-titles-2026-12-04
- `CPR for Healthcare Providers (BLS)` (merge) into `CPR for Healthcare Providers`, plan exhibit-common-titles-2026-12-04
- `Emergency Medical Responder (EMR) Certification` (merge) into `Emergency Medical Responder`, plan exhibit-common-titles-2026-12-04
- `Emergency Medical Technician Preparation (EMT Prep)` (merge) into `Emergency Medical Technician Preparation`, plan exhibit-common-titles-2026-12-04
- `Exercise for Fitness (Military)` (merge) into `Exercise for Fitness`, plan exhibit-common-titles-2026-12-04
- `Private Pilot Certificate` (merge) into `FAA Private Pilot Certificate`, plan exhibit-common-titles-2026-12-04
- `SFT Fire Inspector 1C` (merge) into `Fire Inspector 1C`, plan exhibit-common-titles-2026-12-04
- `SFT Fire Inspector 1D` (merge) into `Fire Inspector 1D`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2A — Human Resource Management` (merge) into `Fire Officer: Company Officer 2A`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2A: Human Resource Management for Company Officer` (merge) into `Fire Officer: Company Officer 2A`, plan exhibit-common-titles-2026-12-04
- `Fire Officer 2A: Human Resource Management` (merge) into `Fire Officer: Company Officer 2A`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2A` (merge) into `Fire Officer: Company Officer 2A`, plan exhibit-common-titles-2026-12-04
- `SFT Company Officer 2A` (merge) into `Fire Officer: Company Officer 2A`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2B — General Administrative Functions` (merge) into `Fire Officer: Company Officer 2B`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2B: General Administrative Functions for Company Officers` (merge) into `Fire Officer: Company Officer 2B`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2B` (merge) into `Fire Officer: Company Officer 2B`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2C` (merge) into `Fire Officer: Company Officer 2C`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2C: Fire Inspections and Investigations for Company Officers` (merge) into `Fire Officer: Company Officer 2C`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2D — All Risk Command Operations` (merge) into `Fire Officer: Company Officer 2D`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2D: All-Risk Command Operations for Company Officers` (merge) into `Fire Officer: Company Officer 2D`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2D` (merge) into `Fire Officer: Company Officer 2D`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2E` (merge) into `Fire Officer: Company Officer 2E`, plan exhibit-common-titles-2026-12-04
- `Company Officer 2E: Wildland Incident Operations for Company Officers` (merge) into `Fire Officer: Company Officer 2E`, plan exhibit-common-titles-2026-12-04
- `Fire Protect Equipment and Systems` (merge) into `Fire Protection Equipment and Systems`, plan exhibit-common-titles-2026-12-04
- `SFT Firefighter 2` (merge) into `Firefighter 2`, plan exhibit-common-titles-2026-12-04
- `First Aid, CPR and AED` (merge) into `First Aid, CPR, and AED`, plan exhibit-common-titles-2026-12-04
- `First Aid, CPR, and AED Certification` (merge) into `First Aid, CPR, and AED`, plan exhibit-common-titles-2026-12-04
- `Human Anatomy & Physiology Iii` (merge) into `Human Anatomy and Physiology 3`, plan exhibit-common-titles-2026-12-04
- `Sound and Communication Systems Installer Apprenticeship` (merge) into `IBEW Sound and Communication Systems Installer Apprenticeship`, plan exhibit-common-titles-2026-12-04
- `Interpersonal Communication (JST Military Credit)` (rename) into `Interpersonal Communication`, plan exhibit-common-titles-2026-12-04
- `Automotive Service and Introduction` (merge) into `Introduction to Automotive Service`, plan exhibit-common-titles-2026-12-04
- `Introduction to Gas Tungsten Arc Welding (GTAW)` (merge) into `Introduction to Gas Tungsten Arc Welding`, plan exhibit-common-titles-2026-12-04
- `Introduction to Human Communication (JST Military Credit)` (rename) into `Introduction to Human Communication`, plan exhibit-common-titles-2026-12-04
- `S-190 Introduction to Wildland Fire Behavior` (merge) into `Introduction to Wildland Fire Behavior (S-190)`, plan exhibit-common-titles-2026-12-04
- `NWCG S-190 — Introduction to Wildland Fire Behavior` (merge) into `Introduction to Wildland Fire Behavior (S-190)`, plan exhibit-common-titles-2026-12-04
- `Wildland Fire Behavior (S-190)` (merge) into `Introduction to Wildland Fire Behavior (S-190)`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing 2` (merge) into `Ironworker Apprenticeship: Reinforcing, Period 2`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 2` (merge) into `Ironworker Apprenticeship: Reinforcing, Period 2`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist (generic)` (merge) into `Microsoft Office Specialist`, plan exhibit-common-titles-2026-12-04
- `Welding Level 1` (merge) into `NCCER Welding Level 1`, plan exhibit-common-titles-2026-12-04
- `NCCER Welding Level 2 Certification` (merge) into `NCCER Welding Level 2`, plan exhibit-common-titles-2026-12-04
- `Networking Essentials (JST Military Credit)` (rename) into `Networking Essentials`, plan exhibit-common-titles-2026-12-04
- `Fundamentals of Nursing` (merge) into `Nursing Fundamentals`, plan exhibit-common-titles-2026-12-04
- `OSHA Safety Training (generic)` (merge) into `OSHA Safety Training`, plan exhibit-common-titles-2026-12-04
- `Personal Health and Wellness (Military)` (merge) into `Personal Health and Wellness`, plan exhibit-common-titles-2026-12-04
- `Personal Training Certification` (merge) into `Personal Training`, plan exhibit-common-titles-2026-12-04
- `Survey of Anatomy and Physiology` (merge) into `Survey of Human Anatomy and Physiology`, plan exhibit-common-titles-2026-12-04
- `History of the United States to 1877` (merge) into `United States History to 1877`, plan exhibit-common-titles-2026-12-04
- `2-D Foundations` (rename) into `2D Foundations`, plan exhibit-common-titles-2026-12-04
- `2D Design` (merge) into `2D Design 1`, plan exhibit-common-titles-2026-12-04
- `2D Design Beginning` (merge) into `2D Design 1`, plan exhibit-common-titles-2026-12-04
- `3D Animation` (rename) into `3D Animation 1`, plan exhibit-common-titles-2026-12-04
- `3D Animation Intermediate` (rename) into `3D Animation 2`, plan exhibit-common-titles-2026-12-04
- `3D Solid Modeling 1` (rename) into `SolidWorks Modeling 1`, plan exhibit-common-titles-2026-12-04
- `ACSM Certified Personal Trainer (ACSM-CPT)` (rename) into `ACSM Certified Personal Trainer (CPT)`, plan exhibit-common-titles-2026-12-04
- `Adobe Certified Professional — Acrobat` (rename) into `Adobe Certified Professional: Acrobat`, plan exhibit-common-titles-2026-12-04
- `Adobe Certified Professional — Visual Design (Photoshop)` (rename) into `Adobe Certified Professional: Visual Design (Photoshop)`, plan exhibit-common-titles-2026-12-04
- `Adobe Photoshop Basics` (merge) into `Adobe Photoshop 1`, plan exhibit-common-titles-2026-12-04
- `Adult CPR & Standard First Aid` (rename) into `Adult CPR and Standard First Aid`, plan exhibit-common-titles-2026-12-04
- `Adv ESL: Writing and Grammar` (rename) into `ESL Writing and Grammar Advanced`, plan exhibit-common-titles-2026-12-04
- `AI (Artificial Intelligence) in the Workplace` (rename) into `Artificial Intelligence in the Workplace`, plan exhibit-common-titles-2026-12-04
- `Air Conditioning Fundamentals` (merge) into `Air Conditioning 1`, plan exhibit-common-titles-2026-12-04
- `Air Conditioning Intermediate` (rename) into `Air Conditioning 2`, plan exhibit-common-titles-2026-12-04
- `Air Conditioning Principles` (merge) into `Air Conditioning 1`, plan exhibit-common-titles-2026-12-04
- `AP 2-D Art and Design` (rename) into `AP 2D Art and Design`, plan exhibit-common-titles-2026-12-04
- `Applications of 2D CAD` (merge) into `2D CAD 1`, plan exhibit-common-titles-2026-12-04
- `Apprenticeship  Chassis Lab` (rename) into `Apprenticeship Chassis Lab`, plan exhibit-common-titles-2026-12-04
- `Arc & Gas Welding` (rename) into `Arc and Gas Welding`, plan exhibit-common-titles-2026-12-04
- `Architecture and Green Design: Implementation using AutoCAD` (rename) into `Architecture and Green Design: Implementation Using AutoCAD`, plan exhibit-common-titles-2026-12-04
- `Army Child and Youth Services — Child Development` (rename) into `Army Child and Youth Services: Child Development`, plan exhibit-common-titles-2026-12-04
- `Army MOS 31B — Military Police (Skill Levels 30–40)` (rename) into `Army MOS 31B: Military Police (Skill Levels 30–40)`, plan exhibit-common-titles-2026-12-04
- `ASE A1 — Engine Repair` (rename) into `ASE A1: Engine Repair`, plan exhibit-common-titles-2026-12-04
- `Engine Repair (ASE A1)` (rename) into `Engine Repair (ASE A1 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A2 — Automatic Transmission/Transaxle` (rename) into `ASE A2: Automatic Transmission/Transaxle`, plan exhibit-common-titles-2026-12-04
- `Automatic Transmission/Transaxle (ASE A2)` (rename) into `Automatic Transmission/Transaxle (ASE A2 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A3 — Manual Drive Train and Axles` (rename) into `ASE A3: Manual Drive Train and Axles`, plan exhibit-common-titles-2026-12-04
- `Manual Drive Train and Axles (ASE A3)` (rename) into `Manual Drive Train and Axles (ASE A3 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A4 — Suspension and Steering` (rename) into `ASE A4: Suspension and Steering`, plan exhibit-common-titles-2026-12-04
- `Suspension and Steering (ASE A4 standards)` (merge) into `Suspension and Steering (ASE A4 Standards)`, plan exhibit-common-titles-2026-12-04
- `Suspension and Steering (ASE A4)` (merge) into `Suspension and Steering (ASE A4 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A5 — Brakes` (rename) into `ASE A5: Brakes`, plan exhibit-common-titles-2026-12-04
- `Brakes (ASE A5 standards)` (merge) into `Brakes (ASE A5 Standards)`, plan exhibit-common-titles-2026-12-04
- `Brakes (ASE A5)` (merge) into `Brakes (ASE A5 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A6 — Electrical/Electronic Systems` (rename) into `ASE A6: Electrical/Electronic Systems`, plan exhibit-common-titles-2026-12-04
- `Electrical/Electronic Systems (ASE A6)` (rename) into `Electrical/Electronic Systems (ASE A6 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A7 — Heating and Air Conditioning` (rename) into `ASE A7: Heating and Air Conditioning`, plan exhibit-common-titles-2026-12-04
- `Heating and Air Conditioning (ASE A7 standards)` (merge) into `Heating and Air Conditioning (ASE A7 Standards)`, plan exhibit-common-titles-2026-12-04
- `Heating and Air Conditioning (ASE A7)` (merge) into `Heating and Air Conditioning (ASE A7 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A8 — Engine Performance` (rename) into `ASE A8: Engine Performance`, plan exhibit-common-titles-2026-12-04
- `Engine Performance (ASE A8 standards)` (merge) into `Engine Performance (ASE A8 Standards)`, plan exhibit-common-titles-2026-12-04
- `Engine Performance (ASE A8)` (merge) into `Engine Performance (ASE A8 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE A9 — Light Vehicle Diesel Engines` (rename) into `ASE A9: Light Vehicle Diesel Engines`, plan exhibit-common-titles-2026-12-04
- `Light Vehicle Diesel Engines (ASE A9)` (rename) into `Light Vehicle Diesel Engines (ASE A9 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE C1 or G1 — Service Consultant or Auto Maintenance and Light Repair` (rename) into `ASE C1 or G1: Service Consultant or Auto Maintenance and Light Repair`, plan exhibit-common-titles-2026-12-04
- `ASE C1 — Service Consultant` (rename) into `ASE C1: Service Consultant`, plan exhibit-common-titles-2026-12-04
- `ASE F1 — Alternate Fuels (CNG Light Vehicles)` (rename) into `ASE F1: Alternate Fuels (CNG Light Vehicles)`, plan exhibit-common-titles-2026-12-04
- `ASE G1 — Auto Maintenance and Light Repair` (rename) into `ASE G1: Auto Maintenance and Light Repair`, plan exhibit-common-titles-2026-12-04
- `ASE L1 — Advanced Engine Performance Specialist` (rename) into `ASE L1: Advanced Engine Performance Specialist`, plan exhibit-common-titles-2026-12-04
- `Engine Performance Specialist (ASE L1) Advanced` (rename) into `Advanced Engine Performance Specialist (ASE L1 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE L3 — Light Duty Hybrid/Electric Vehicle Specialist` (rename) into `ASE L3: Light Duty Hybrid/Electric Vehicle Specialist`, plan exhibit-common-titles-2026-12-04
- `Light Duty Hybrid/Electric Vehicle Specialist (ASE L3)` (rename) into `Light Duty Hybrid/Electric Vehicle Specialist (ASE L3 Standards)`, plan exhibit-common-titles-2026-12-04
- `ASE L4 — Advanced Driver Assistance Systems (ADAS) Specialist` (rename) into `ASE L4: Advanced Driver Assistance Systems (ADAS) Specialist`, plan exhibit-common-titles-2026-12-04
- `ASE T8 — Preventive Maintenance Inspection` (rename) into `ASE T8: Preventive Maintenance Inspection`, plan exhibit-common-titles-2026-12-04
- `ASE xEV — Electrified Vehicle Safety` (rename) into `ASE xEV: Electrified Vehicle Safety`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX Pipe Welder Qualification — GMAW & FCAW` (rename) into `ASME BPVC Section IX Pipe Welder Qualification: GMAW and FCAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX Pipe Welder Qualification — GTAW` (rename) into `ASME BPVC Section IX Pipe Welder Qualification: GTAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX Pipe Welder Qualification — SMAW` (rename) into `ASME BPVC Section IX Pipe Welder Qualification: SMAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX — FCAW Welder Qualification` (rename) into `ASME BPVC Section IX Welder Qualification: FCAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX — GMAW Welder Qualification` (rename) into `ASME BPVC Section IX Welder Qualification: GMAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX — GTAW Welder Qualification` (rename) into `ASME BPVC Section IX Welder Qualification: GTAW`, plan exhibit-common-titles-2026-12-04
- `ASME BPVC Section IX — SMAW Welder Qualification` (rename) into `ASME BPVC Section IX Welder Qualification: SMAW`, plan exhibit-common-titles-2026-12-04
- `ASNT Level 1 — Infrared and Thermal Testing` (rename) into `ASNT Level 1: Infrared and Thermal Testing`, plan exhibit-common-titles-2026-12-04
- `Auto Electrical/Electronic Systems (ASE A6 standards)` (rename) into `Automotive Electrical/Electronic Systems (ASE A6 Standards)`, plan exhibit-common-titles-2026-12-04
- `Autodesk Certified User and Professional — AutoCAD` (rename) into `Autodesk Certified User and Professional: AutoCAD`, plan exhibit-common-titles-2026-12-04
- `Autodesk Certified User and Professional — Revit Architecture` (rename) into `Autodesk Certified User and Professional: Revit Architecture`, plan exhibit-common-titles-2026-12-04
- `Automotive Maintenance & Light Repair` (rename) into `Automotive Maintenance and Light Repair`, plan exhibit-common-titles-2026-12-04
- `Automotive Suspension, Steering and Alignment` (merge) into `Automotive Suspension, Steering and Alignment Systems`, plan exhibit-common-titles-2026-12-04
- `Automotive Technology (AUTO INT)` (merge) into `Introduction to Automotive Technology`, plan exhibit-common-titles-2026-12-04
- `Automotive Technology (AUTO INTL)` (rename) into `Introduction to Automotive Technology Lab`, plan exhibit-common-titles-2026-12-04
- `AWS B2.2/B2.2M Brazing Performance Qualification` (rename) into `AWS B2.2/B2.2M Brazing Performance Welder Qualification`, plan exhibit-common-titles-2026-12-04
- `AWS Certified Developer — Associate` (rename) into `AWS Certified Developer: Associate`, plan exhibit-common-titles-2026-12-04
- `AWS Certified Solutions Architect — Associate` (rename) into `AWS Certified Solutions Architect: Associate`, plan exhibit-common-titles-2026-12-04
- `AWS D1.1 Structural Welding Certification — FCAW (E71T-8)` (rename) into `AWS D1.1 Structural Welding Certification: FCAW (E71T-8)`, plan exhibit-common-titles-2026-12-04
- `AWS D1.1 Structural Welding Certification — SMAW (E7018)` (rename) into `AWS D1.1 Structural Welding Certification: SMAW (E7018)`, plan exhibit-common-titles-2026-12-04
- `AWS Welder Qualification — D1.1/D1.3/D17.1` (rename) into `AWS Welder Qualification: D1.1/D1.3/D17.1`, plan exhibit-common-titles-2026-12-04
- `Basic Automotive Electrical System Fundamentals` (merge) into `Basic Automotive Systems`, plan exhibit-common-titles-2026-12-04
- `Basic Refrigeration & AC Lab` (rename) into `Basic Refrigeration and AC Lab`, plan exhibit-common-titles-2026-12-04
- `Basic Wildland Firefighter (S-130/S-190)` (rename) into `Basic Wildland Firefighter (S-130/S-190 Bundle)`, plan exhibit-common-titles-2026-12-04
- `Behavorial Health & Cancer Awareness 2A First-Level Supervisor` (rename) into `Behavioral Health and Cancer Awareness 2A First-Level Supervisor`, plan exhibit-common-titles-2026-12-04
- `Biology and Human Anatomy & Physiology Honors` (rename) into `Biology and Human Anatomy and Physiology Honors`, plan exhibit-common-titles-2026-12-04
- `Biology, Human Anatomy & Physiology` (rename) into `Biology, Human Anatomy and Physiology`, plan exhibit-common-titles-2026-12-04
- `Blueprint Reading` (merge) into `Blueprint Reading 1`, plan exhibit-common-titles-2026-12-04
- `Boatworks 101 — Yacht Propulsion Systems` (rename) into `Boatworks 101: Yacht Propulsion Systems`, plan exhibit-common-titles-2026-12-04
- `Building Automation System (BAS) Certification — Manufacturer and Vendor` (rename) into `Building Automation System (BAS) Certification: Manufacturer and Vendor`, plan exhibit-common-titles-2026-12-04
- `CAD, Rendering & Animation Advanced` (rename) into `CAD, Rendering and Animation Advanced`, plan exhibit-common-titles-2026-12-04
- `CAL-OSHA 30-Hour Construction Industry Training for Electrical & Electronics Technology` (rename) into `CAL-OSHA 30-Hour Construction Industry Training for Electrical and Electronics Technology`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Installer` (rename) into `Carpenters Apprenticeship: Acoustical Installer`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Installer Year 1` (rename) into `Carpenters Apprenticeship: Acoustical Installer Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Installer Year 2` (rename) into `Carpenters Apprenticeship: Acoustical Installer Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Installer Year 3` (rename) into `Carpenters Apprenticeship: Acoustical Installer Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Installer Year 4` (rename) into `Carpenters Apprenticeship: Acoustical Installer Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Acoustical Journeyperson` (rename) into `Carpenters Apprenticeship: Acoustical Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Cabinetmaker` (rename) into `Carpenters Apprenticeship: Cabinetmaker`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Cabinetmaker Year 1` (rename) into `Carpenters Apprenticeship: Cabinetmaker Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Cabinetmaker Year 2` (rename) into `Carpenters Apprenticeship: Cabinetmaker Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Cabinetmaker Year 3` (rename) into `Carpenters Apprenticeship: Cabinetmaker Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Cabinetmaker Year 4` (rename) into `Carpenters Apprenticeship: Cabinetmaker Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter` (rename) into `Carpenters Apprenticeship: Carpenter`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter Journeyperson` (rename) into `Carpenters Apprenticeship: Carpenter Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter Year 1` (rename) into `Carpenters Apprenticeship: Carpenter Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter Year 2` (rename) into `Carpenters Apprenticeship: Carpenter Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter Year 3` (rename) into `Carpenters Apprenticeship: Carpenter Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Carpenter Year 4` (rename) into `Carpenters Apprenticeship: Carpenter Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall and Lather Journeyperson` (rename) into `Carpenters Apprenticeship: Drywall and Lather Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall and Lather Year 1` (rename) into `Carpenters Apprenticeship: Drywall and Lather Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall and Lather Year 2` (rename) into `Carpenters Apprenticeship: Drywall and Lather Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall and Lather Year 3` (rename) into `Carpenters Apprenticeship: Drywall and Lather Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall and Lather Year 4` (rename) into `Carpenters Apprenticeship: Drywall and Lather Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Drywall Applicator` (rename) into `Carpenters Apprenticeship: Drywall Applicator`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Hardwood Floor Layer` (rename) into `Carpenters Apprenticeship: Hardwood Floor Layer`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Hardwood Floor Layer Journeyperson` (rename) into `Carpenters Apprenticeship: Hardwood Floor Layer Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Hardwood Floor Layer Level 1` (rename) into `Carpenters Apprenticeship: Hardwood Floor Layer Level 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Hardwood Floor Layer Level 2` (rename) into `Carpenters Apprenticeship: Hardwood Floor Layer Level 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Hardwood Floor Layer Level 3` (rename) into `Carpenters Apprenticeship: Hardwood Floor Layer Level 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Insulation Installer Year 1` (rename) into `Carpenters Apprenticeship: Insulation Installer Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Insulation Installer Year 2` (rename) into `Carpenters Apprenticeship: Insulation Installer Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Insulation Installer Year Journeyperson` (rename) into `Carpenters Apprenticeship: Insulation Installer Year Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Insulator` (rename) into `Carpenters Apprenticeship: Insulator`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Millwright` (rename) into `Carpenters Apprenticeship: Millwright`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Millwright Year 1` (rename) into `Carpenters Apprenticeship: Millwright Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Millwright Year 2` (rename) into `Carpenters Apprenticeship: Millwright Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Millwright Year 3` (rename) into `Carpenters Apprenticeship: Millwright Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Millwright Year 4` (rename) into `Carpenters Apprenticeship: Millwright Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Modular Installer` (rename) into `Carpenters Apprenticeship: Modular Installer`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Modular System Installer Year 1` (rename) into `Carpenters Apprenticeship: Modular System Installer Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Pile Driver` (rename) into `Carpenters Apprenticeship: Pile Driver`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Pile Driver Year 1` (rename) into `Carpenters Apprenticeship: Pile Driver Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Pile Driver Year 2` (rename) into `Carpenters Apprenticeship: Pile Driver Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Pile Driver Year 3` (rename) into `Carpenters Apprenticeship: Pile Driver Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Pile Driver Year 4` (rename) into `Carpenters Apprenticeship: Pile Driver Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector` (rename) into `Carpenters Apprenticeship: Scaffold Erector`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector Journeyperson` (rename) into `Carpenters Apprenticeship: Scaffold Erector Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector Year 1` (rename) into `Carpenters Apprenticeship: Scaffold Erector Year 1`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector Year 2` (rename) into `Carpenters Apprenticeship: Scaffold Erector Year 2`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector Year 3` (rename) into `Carpenters Apprenticeship: Scaffold Erector Year 3`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Scaffold Erector Year 4` (rename) into `Carpenters Apprenticeship: Scaffold Erector Year 4`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Shingler` (rename) into `Carpenters Apprenticeship: Shingler`, plan exhibit-common-titles-2026-12-04
- `Carpenters Apprenticeship — Shingler Journeyperson` (rename) into `Carpenters Apprenticeship: Shingler Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Carpenters Training Committee for Northern California Apprenticeship — CARP 707` (rename) into `Carpenters Training Committee for Northern California Apprenticeship: CARP 707`, plan exhibit-common-titles-2026-12-04
- `Carpenters Training Committee for Northern California Apprenticeship — CARP 710` (rename) into `Carpenters Training Committee for Northern California Apprenticeship: CARP 710`, plan exhibit-common-titles-2026-12-04
- `Carpenters Training Committee for Northern California Apprenticeship — CARP 713` (rename) into `Carpenters Training Committee for Northern California Apprenticeship: CARP 713`, plan exhibit-common-titles-2026-12-04
- `CCDET Clean Truck-Check & HD Safety and Pollution Certifications` (rename) into `CCDET Clean Truck-Check and HD Safety and Pollution Certifications`, plan exhibit-common-titles-2026-12-04
- `Center for Financial Training (CFT) — Human Relations` (rename) into `Center for Financial Training (CFT): Human Relations`, plan exhibit-common-titles-2026-12-04
- `Center for Financial Training (CFT) — Human Resources Management` (rename) into `Center for Financial Training (CFT): Human Resources Management`, plan exhibit-common-titles-2026-12-04
- `Center for Financial Training (CFT) — Management` (rename) into `Center for Financial Training (CFT): Management`, plan exhibit-common-titles-2026-12-04
- `Center for Financial Training (CFT) — Marketing` (rename) into `Center for Financial Training (CFT): Marketing`, plan exhibit-common-titles-2026-12-04
- `Center for Financial Training (CFT) — Supervision` (rename) into `Center for Financial Training (CFT): Supervision`, plan exhibit-common-titles-2026-12-04
- `Chief Fire Officer 3A — Human Resource Management` (rename) into `Chief Fire Officer 3A: Human Resource Management`, plan exhibit-common-titles-2026-12-04
- `Chief Fire Officer 3B — Budget and Fiscal Responsibilities` (rename) into `Chief Fire Officer 3B: Budget and Fiscal Responsibilities`, plan exhibit-common-titles-2026-12-04
- `Chief Fire Officer 3C — General Administrative Functions` (rename) into `Chief Fire Officer 3C: General Administrative Functions`, plan exhibit-common-titles-2026-12-04
- `Chief Fire Officer 3D — Emergency Service Delivery Responsibilities` (rename) into `Chief Fire Officer 3D: Emergency Service Delivery Responsibilities`, plan exhibit-common-titles-2026-12-04
- `Cisco Networking Academy — Networking Essentials` (rename) into `Cisco Networking Academy: Networking Essentials`, plan exhibit-common-titles-2026-12-04
- `Class Piano — Beginning 2` (rename) into `Class Piano: Beginning 2`, plan exhibit-common-titles-2026-12-04
- `CLP — C Certified Professional Programmer` (rename) into `CLP: C Certified Professional Programmer`, plan exhibit-common-titles-2026-12-04
- `Commercial & Industrial Wiring` (rename) into `Commercial and Industrial Wiring`, plan exhibit-common-titles-2026-12-04
- `Computer Aided Manufacturing — Mastercam` (rename) into `Computer Aided Manufacturing: Mastercam`, plan exhibit-common-titles-2026-12-04
- `Computer Networks` (merge) into `Computer Network Fundamentals`, plan exhibit-common-titles-2026-12-04
- `Continuing Education Units (CEU) — San Marcos` (rename) into `Continuing Education Units (CEU): San Marcos`, plan exhibit-common-titles-2026-12-04
- `CPE — C++ Certified Entry Level Programmer` (rename) into `CPE: C++ Certified Entry Level Programmer`, plan exhibit-common-titles-2026-12-04
- `CPP — C++ Certified Professional Programmer` (rename) into `CPP: C++ Certified Professional Programmer`, plan exhibit-common-titles-2026-12-04
- `Creating Accessible Documents` (merge) into `Creating Accessible Materials`, plan exhibit-common-titles-2026-12-04
- `Creating Accessible Media` (merge) into `Creating Accessible Materials`, plan exhibit-common-titles-2026-12-04
- `Creo and SolidWorks Intermediate` (rename) into `Creo and SolidWorks Modeling 2`, plan exhibit-common-titles-2026-12-04
- `Criminal Justice Academy Fire Service Conditioning & Physical Agility Development` (rename) into `Criminal Justice Academy Fire Service Conditioning and Physical Agility Development`, plan exhibit-common-titles-2026-12-04
- `Criminal Justice Report Writing` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Culinary Arts` (merge) into `Culinary Arts 1`, plan exhibit-common-titles-2026-12-04
- `Culinary Arts 201` (rename) into `Culinary Arts 3`, plan exhibit-common-titles-2026-12-04
- `Culinary Arts Intermediate` (rename) into `Culinary Arts 2`, plan exhibit-common-titles-2026-12-04
- `Culinary Arts Orientation & Techniques` (rename) into `Culinary Arts Orientation and Techniques`, plan exhibit-common-titles-2026-12-04
- `Culinary Fundamentals` (merge) into `Culinary Arts 1`, plan exhibit-common-titles-2026-12-04
- `Culinary Fundamentals 1` (merge) into `Culinary Arts 1`, plan exhibit-common-titles-2026-12-04
- `Database Server Administration (JST Military Credit)` (merge) into `Database Server Administration`, plan exhibit-common-titles-2026-12-04
- `Defense Language Proficiency Test (DLPT) — Chinese` (rename) into `Defense Language Proficiency Test (DLPT): Chinese`, plan exhibit-common-titles-2026-12-04
- `Defense Language Proficiency Test (DLPT) — Russian` (rename) into `Defense Language Proficiency Test (DLPT): Russian`, plan exhibit-common-titles-2026-12-04
- `Defense Language Proficiency Test (DLPT) — Spanish` (rename) into `Defense Language Proficiency Test (DLPT): Spanish`, plan exhibit-common-titles-2026-12-04
- `Diagnostic Medical Sonography — Clinical Education 4` (rename) into `Diagnostic Medical Sonography: Clinical Education 4`, plan exhibit-common-titles-2026-12-04
- `Diesel Engine Fuel Systems & Diagnosis` (rename) into `Diesel Engine Fuel Systems and Diagnosis`, plan exhibit-common-titles-2026-12-04
- `Digital Photography Advanced` (rename) into `Digital Photography 3`, plan exhibit-common-titles-2026-12-04
- `Digital Photography Beginning` (rename) into `Digital Photography 1`, plan exhibit-common-titles-2026-12-04
- `Digital Photography Intermediate` (rename) into `Digital Photography 2`, plan exhibit-common-titles-2026-12-04
- `Door and Door Frames — Layout and Frame` (rename) into `Door and Door Frames: Layout and Frame`, plan exhibit-common-titles-2026-12-04
- `Drywall Applications — Production Drywall Hanging` (rename) into `Drywall Applications: Production Drywall Hanging`, plan exhibit-common-titles-2026-12-04
- `ECON C2001: Principles of Microeconomics` (rename) into `Principles of Microeconomics`, plan exhibit-common-titles-2026-12-04
- `ECON C2002: Principles of Macroeconomics` (rename) into `Principles of Macroeconomics`, plan exhibit-common-titles-2026-12-04
- `Electrical Training Program — COMET` (rename) into `Electrical Training Program: COMET`, plan exhibit-common-titles-2026-12-04
- `Electrical Training Program — Electric Vehicle` (rename) into `Electrical Training Program: Electric Vehicle`, plan exhibit-common-titles-2026-12-04
- `Electrician Certificate of Proficiency — Baldwin Park Adult & Community Education` (rename) into `Electrician Certificate of Proficiency: Baldwin Park Adult and Community Education`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — Orientation` (rename) into `Elevator Constructor Apprenticeship: Orientation`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC100` (rename) into `Elevator Constructor Apprenticeship: RC100`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC200` (rename) into `Elevator Constructor Apprenticeship: RC200`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC300` (rename) into `Elevator Constructor Apprenticeship: RC300`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC400` (rename) into `Elevator Constructor Apprenticeship: RC400`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC500` (rename) into `Elevator Constructor Apprenticeship: RC500`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC600` (rename) into `Elevator Constructor Apprenticeship: RC600`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC700` (rename) into `Elevator Constructor Apprenticeship: RC700`, plan exhibit-common-titles-2026-12-04
- `Elevator Constructor Apprenticeship — RC800` (rename) into `Elevator Constructor Apprenticeship: RC800`, plan exhibit-common-titles-2026-12-04
- `Emergency Medical Response — CPR Pro and Healthcare Provider` (rename) into `Emergency Medical Response: CPR Pro and Healthcare Provider`, plan exhibit-common-titles-2026-12-04
- `Emergency Medical Technician Basic` (merge) into `Emergency Medical Technician`, plan exhibit-common-titles-2026-12-04
- `EMT Certification` (merge) into `Emergency Medical Technician`, plan exhibit-common-titles-2026-12-04
- `EMT Certification — Inland Counties EMS Agency (ICEMA)` (rename) into `Emergency Medical Technician: Inland Counties EMS Agency (ICEMA)`, plan exhibit-common-titles-2026-12-04
- `EMT Refresher Course` (rename) into `Emergency Medical Technician Refresher Course`, plan exhibit-common-titles-2026-12-04
- `EMT-2 Certification` (rename) into `Emergency Medical Technician: EMT-2 Certification`, plan exhibit-common-titles-2026-12-04
- `Engine Diagnosis & Repair` (merge) into `Engine Diagnosis and Repair`, plan exhibit-common-titles-2026-12-04
- `Engine Repair` (merge) into `Engine Diagnosis and Repair`, plan exhibit-common-titles-2026-12-04
- `Engineering & Design Advanced` (rename) into `Engineering Design Graphics Advanced`, plan exhibit-common-titles-2026-12-04
- `Engineering Design and CAD` (merge) into `Engineering Design Graphics`, plan exhibit-common-titles-2026-12-04
- `Engineering Design and Development` (merge) into `Engineering Design Graphics`, plan exhibit-common-titles-2026-12-04
- `Engineering Drawing` (merge) into `Engineering Design Graphics`, plan exhibit-common-titles-2026-12-04
- `Engineering Graphics` (merge) into `Engineering Design Graphics`, plan exhibit-common-titles-2026-12-04
- `Equipment Diagnosis & Repair` (rename) into `Equipment Diagnosis and Repair`, plan exhibit-common-titles-2026-12-04
- `ESCO Master Specialist — Gas Heat` (rename) into `ESCO Master Specialist: Gas Heat`, plan exhibit-common-titles-2026-12-04
- `ESCO Master Specialist — Heat Pump Installer and Heat Pump Service` (rename) into `ESCO Master Specialist: Heat Pump Installer and Heat Pump Service`, plan exhibit-common-titles-2026-12-04
- `ESCO Master Specialist — Light Commercial Air Conditioning` (rename) into `ESCO Master Specialist: Light Commercial Air Conditioning`, plan exhibit-common-titles-2026-12-04
- `ESCO Master Specialist — Light Commercial Refrigeration` (rename) into `ESCO Master Specialist: Light Commercial Refrigeration`, plan exhibit-common-titles-2026-12-04
- `ESCO Master Specialist — Principles of Electrical and Refrigeration Theory` (rename) into `ESCO Master Specialist: Principles of Electrical and Refrigeration Theory`, plan exhibit-common-titles-2026-12-04
- `ESL - Comprehensive 1` (merge) into `ESL Multiple Skills 1`, plan exhibit-common-titles-2026-12-04
- `ESL - Comprehensive 5` (rename) into `ESL Multiple Skills 5`, plan exhibit-common-titles-2026-12-04
- `ESL - Foundations` (merge) into `ESL Multiple Skills 1`, plan exhibit-common-titles-2026-12-04
- `ESL 108C` (merge) into `ESL Exploring Culture through Academic Discourse 1`, plan exhibit-common-titles-2026-12-04
- `ESL Academic Reading & Writing Advanced` (merge) into `ESL Academic Reading and Writing Advanced`, plan exhibit-common-titles-2026-12-04
- `ESL Accelerated Reading and Writing Advanced` (merge) into `ESL Academic Reading and Writing Advanced`, plan exhibit-common-titles-2026-12-04
- `ESL Reading and Writing Low Advanced` (merge) into `ESL Academic Reading and Writing Advanced`, plan exhibit-common-titles-2026-12-04
- `Exploring Culture through Academic Discourse 1` (merge) into `ESL Exploring Culture through Academic Discourse 1`, plan exhibit-common-titles-2026-12-04
- `Exploring Culture through Academic Discourse 2` (rename) into `ESL Exploring Culture through Academic Discourse 2`, plan exhibit-common-titles-2026-12-04
- `FAA Certified Flight Instructor — Instrument (CFII)` (rename) into `FAA Certified Flight Instructor: Instrument (CFII)`, plan exhibit-common-titles-2026-12-04
- `FAA Mechanic Certificate — Airframe and Powerplant (A&P)` (rename) into `FAA Mechanic Certificate: Airframe and Powerplant (A&P)`, plan exhibit-common-titles-2026-12-04
- `FAA Mechanic Certificate — Airframe or Powerplant Rating` (rename) into `FAA Mechanic Certificate: Airframe or Powerplant Rating`, plan exhibit-common-titles-2026-12-04
- `FAA Mechanic Certificate — Airframe Rating` (rename) into `FAA Mechanic Certificate: Airframe Rating`, plan exhibit-common-titles-2026-12-04
- `FAA Mechanic Certificate — Powerplant Rating` (rename) into `FAA Mechanic Certificate: Powerplant Rating`, plan exhibit-common-titles-2026-12-04
- `FAA Pilot Certificate — Helicopter Rating` (rename) into `FAA Pilot Certificate: Helicopter Rating`, plan exhibit-common-titles-2026-12-04
- `FEMA IS-200 Basic Incident Command System (ICS)` (merge) into `FEMA IS-200 Basic Incident Command System for Initial Response`, plan exhibit-common-titles-2026-12-04
- `FEMA IS-200 — Incident Command System for Single Resources and Initial Action Incidents` (merge) into `FEMA IS-200 Basic Incident Command System for Initial Response`, plan exhibit-common-titles-2026-12-04
- `FEMA IS-700 — Introduction to National Incident Management System (NIMS)` (rename) into `FEMA IS-700 Introduction to National Incident Management System (NIMS)`, plan exhibit-common-titles-2026-12-04
- `Field Studies & Seminar 1` (rename) into `Field Studies and Seminar 1`, plan exhibit-common-titles-2026-12-04
- `Figure Drawing` (merge) into `Figure Drawing 1`, plan exhibit-common-titles-2026-12-04
- `Fire Company Officer 2D & 2E` (rename) into `Fire Company Officer 2D and 2E`, plan exhibit-common-titles-2026-12-04
- `Fire Control 3A — Structural Fire Fighting in Acquired Structures` (rename) into `Fire Control 3A: Structural Fire Fighting in Acquired Structures`, plan exhibit-common-titles-2026-12-04
- `Fire Control 3B — Structural Fire Fighting in Live-fire Simulators` (rename) into `Fire Control 3B: Structural Fire Fighting in Live-fire Simulators`, plan exhibit-common-titles-2026-12-04
- `Fire Control 4A — Ignitable Liquids and Gases Awareness and Operations` (rename) into `Fire Control 4A: Ignitable Liquids and Gases Awareness and Operations`, plan exhibit-common-titles-2026-12-04
- `Fire Hydraulics` (merge) into `Fire Hydraulics and Water Supply`, plan exhibit-common-titles-2026-12-04
- `Fire Inspector I` (merge) into `Fire Inspector 1`, plan exhibit-common-titles-2026-12-04
- `Fire Inspector II` (rename) into `Fire Inspector 2`, plan exhibit-common-titles-2026-12-04
- `Fire Inspector — California Specific` (rename) into `Fire Inspector: California Specific`, plan exhibit-common-titles-2026-12-04
- `Fire Instructor II` (merge) into `Fire Instructor 2`, plan exhibit-common-titles-2026-12-04
- `Fire Officer II` (merge) into `Fire Officer 2`, plan exhibit-common-titles-2026-12-04
- `Fire Officer — Company Officer 2A–2E (Full Series)` (rename) into `Fire Officer: Company Officer 2A–2E (Full Series)`, plan exhibit-common-titles-2026-12-04
- `Fire Science Career Devopment Promotions` (rename) into `Fire Science Career Development Promotions`, plan exhibit-common-titles-2026-12-04
- `Fire Science Tactics & Strategy` (rename) into `Fire Science Tactics and Strategy`, plan exhibit-common-titles-2026-12-04
- `Fire Service Conditioning & Physical Agility Development` (rename) into `Fire Service Conditioning and Physical Agility Development`, plan exhibit-common-titles-2026-12-04
- `Fire Service In-Service Training — Administration` (rename) into `Fire Service In-Service Training: Administration`, plan exhibit-common-titles-2026-12-04
- `Fire Service In-Service Training — Command & Control` (rename) into `Fire Service In-Service Training: Command and Control`, plan exhibit-common-titles-2026-12-04
- `Fire Service In-Service Training — EMS` (rename) into `Fire Service In-Service Training: EMS`, plan exhibit-common-titles-2026-12-04
- `Fire Service In-Service Training — Operations` (rename) into `Fire Service In-Service Training: Operations`, plan exhibit-common-titles-2026-12-04
- `Fire Service In-Service Training — Special Operations` (rename) into `Fire Service In-Service Training: Special Operations`, plan exhibit-common-titles-2026-12-04
- `Firefighter 1 Academy — Advanced` (rename) into `Firefighter 1 Academy: Advanced`, plan exhibit-common-titles-2026-12-04
- `Firefighter 1 — Haz Mat + WMD` (rename) into `Firefighter 1: Haz Mat and WMD`, plan exhibit-common-titles-2026-12-04
- `Firefighter I` (merge) into `Firefighter 1`, plan exhibit-common-titles-2026-12-04
- `Firefighter I Academy` (merge) into `Firefighter 1 Academy`, plan exhibit-common-titles-2026-12-04
- `Firefighter II` (merge) into `Firefighter 2`, plan exhibit-common-titles-2026-12-04
- `First Receiver Operations & Decontamination for Healthcare` (rename) into `First Receiver Operations and Decontamination for Healthcare`, plan exhibit-common-titles-2026-12-04
- `Fundamentals of Public Speaking` (merge) into `Public Speaking`, plan exhibit-common-titles-2026-12-04
- `Fundamentals of Public Speaking (JST Military Credit)` (merge) into `Public Speaking`, plan exhibit-common-titles-2026-12-04
- `SMART Sheet Metal Apprenticeship — Year 1` (rename) into `SMART Sheet Metal Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Apprenticeship — Year 1` (rename) into `Sheet Metal Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `SMART Sheet Metal Apprenticeship — Year 2` (rename) into `SMART Sheet Metal Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Apprenticeship — Year 2` (rename) into `Sheet Metal Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `SMART Sheet Metal Apprenticeship — Year 3` (rename) into `SMART Sheet Metal Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Apprenticeship — Year 3` (rename) into `Sheet Metal Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `SMART Sheet Metal Apprenticeship — Year 4` (rename) into `SMART Sheet Metal Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Apprenticeship — Year 4` (rename) into `Sheet Metal Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Apprenticeship — Year 1` (rename) into `UA Air Conditioning and Refrigeration Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 1` (rename) into `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Apprenticeship — Year 2` (rename) into `UA Air Conditioning and Refrigeration Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 2` (rename) into `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Apprenticeship — Year 3` (rename) into `UA Air Conditioning and Refrigeration Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 3` (rename) into `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Apprenticeship — Year 4` (rename) into `UA Air Conditioning and Refrigeration Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 4` (rename) into `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Apprenticeship — Year 5` (rename) into `UA Air Conditioning and Refrigeration Apprenticeship: Year 5`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 5` (rename) into `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 5`, plan exhibit-common-titles-2026-12-04
- `Graphic Communications 1 — Orthographic Drawings` (rename) into `Graphic Communications 1: Orthographic Drawings`, plan exhibit-common-titles-2026-12-04
- `Hazardous Materials First Responder Operational — Decontamination` (rename) into `Hazardous Materials First Responder Operational: Decontamination`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Journeyperson` (rename) into `IBEW Electrician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Information & Communication Technology Essentials` (rename) into `Information and Communication Technology Essentials`, plan exhibit-common-titles-2026-12-04
- `Internship in Computer Science Discussion` (merge) into `Internship in Computer Science`, plan exhibit-common-titles-2026-12-04
- `Intro to Addiction Studies: Addiction and the Community` (rename) into `Introduction to Addiction Studies: Addiction and the Community`, plan exhibit-common-titles-2026-12-04
- `Intro to Automotive Mechanics` (rename) into `Introduction to Automotive Mechanics`, plan exhibit-common-titles-2026-12-04
- `Intro to Renewable Energy` (rename) into `Introduction to Renewable Energy`, plan exhibit-common-titles-2026-12-04
- `Introduction to Web Development HTML5 & CSS` (rename) into `Introduction to Web Development HTML5 and CSS`, plan exhibit-common-titles-2026-12-04
- `Investigative Report Writing` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Journeyperson` (rename) into `Ironworker Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `High-Intermediate Academic Reading and Writing (ESL)` (rename) into `ESL Academic Reading and Writing Intermediate`, plan exhibit-common-titles-2026-12-04
- `Museum & Gallery Techniques` (rename) into `Museum and Gallery Techniques`, plan exhibit-common-titles-2026-12-04
- `Nondestructive Testing Technician Apprenticeship — Journeyperson` (rename) into `Nondestructive Testing Technician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Practical PC & Career Technologies` (rename) into `Practical PC and Career Technologies`, plan exhibit-common-titles-2026-12-04
- `Principles & Practices of Teaching Young Children` (rename) into `Principles and Practices of Teaching Young Children`, plan exhibit-common-titles-2026-12-04
- `Principles of Management` (merge) into `Principles of Management Leadership`, plan exhibit-common-titles-2026-12-04
- `Report Writing` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Report Writing for Peace Officers` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Residential Electrician Certification` (merge) into `Residential Electrician Journeyman Certificate`, plan exhibit-common-titles-2026-12-04
- `Retail Operations Specialist Apprenticeship — Journeyperson` (rename) into `Retail Operations Specialist Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Air Conditioning Mechanic Apprenticeship — Journeyperson` (rename) into `Sheet Metal Air Conditioning Mechanic Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Apprenticeship — Journeyperson` (rename) into `Sheet Metal Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Service Technician Apprenticeship — Journeyperson` (rename) into `Sheet Metal Service Technician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Swiftwater & Flood Rescue Operations (NFPA 1670)` (rename) into `Swiftwater and Flood Rescue Operations (NFPA 1670)`, plan exhibit-common-titles-2026-12-04
- `Tech of Smartphones & Mobile` (rename) into `Tech of Smartphones and Mobile`, plan exhibit-common-titles-2026-12-04
- `Test, Adjust and Balance (TAB) Technician Apprenticeship — Journeyperson` (rename) into `Test, Adjust and Balance (TAB) Technician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Air Conditioning and Refrigeration Service Technician Apprenticeship — Journeyperson` (rename) into `UA Air Conditioning and Refrigeration Service Technician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Year 1` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `UA Plumbing Technology Apprenticeship — Journeyperson` (rename) into `UA Plumbing Technology Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Refrigeration Service Technician Apprenticeship — Journeyperson` (rename) into `UA Refrigeration Service Technician Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Residential Plumbing Apprenticeship — Journeyperson` (rename) into `UA Residential Plumbing Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter and Pipefitter Apprenticeship — Year 4` (rename) into `UA Steamfitter and Pipefitter Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter Apprenticeship — Journeyperson` (rename) into `UA Steamfitter Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitting and Pipefitting Technology Apprenticeship — Journeyperson` (rename) into `UA Steamfitting and Pipefitting Technology Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Welder Apprenticeship — Level 1` (rename) into `UA Welder Apprenticeship: Level 1`, plan exhibit-common-titles-2026-12-04
- `Virtual Lab School — Child Development` (rename) into `Virtual Lab School: Child Development`, plan exhibit-common-titles-2026-12-04
- `Intermediate Wildland Fire Behavior` (merge) into `Intermediate Wildland Fire Behavior (S-290)`, plan exhibit-common-titles-2026-12-04
- `Garde Manger — Intermediate Professional Culinary Cookery` (rename) into `Garde Manger: Intermediate Professional Culinary Cookery`, plan exhibit-common-titles-2026-12-04
- `General Electrician Certification — Solar` (rename) into `General Electrician Certification: Solar`, plan exhibit-common-titles-2026-12-04
- `Generic Credit by Exam — San Diego Miramar College` (rename) into `Generic Credit by Exam: San Diego Miramar College`, plan exhibit-common-titles-2026-12-04
- `Generic Credit by Exam — San Jose City College` (rename) into `Generic Credit by Exam: San Jose City College`, plan exhibit-common-titles-2026-12-04
- `Generic Military Service Credit — Madera College` (rename) into `Generic Military Service Credit: Madera College`, plan exhibit-common-titles-2026-12-04
- `Generic Portfolio Review — San Bernardino Valley College (Water Supply Technology)` (rename) into `Generic Portfolio Review: San Bernardino Valley College (Water Supply Technology)`, plan exhibit-common-titles-2026-12-04
- `Global Climate Change — Introduction to Weather and Climate` (rename) into `Global Climate Change: Introduction to Weather and Climate`, plan exhibit-common-titles-2026-12-04
- `Growth and Development — Adult and Geriatric Psychology` (rename) into `Growth and Development: Adult and Geriatric Psychology`, plan exhibit-common-titles-2026-12-04
- `Introduction to Creo and SolidWorks` (rename) into `Creo and SolidWorks Modeling 1`, plan exhibit-common-titles-2026-12-04
- `Horticultural & Landscape Photography` (rename) into `Horticultural and Landscape Photography`, plan exhibit-common-titles-2026-12-04
- `HTML and CSS Beginning` (rename) into `HTML and CSS 1`, plan exhibit-common-titles-2026-12-04
- `HTML and CSS Intermediate` (rename) into `HTML and CSS 2`, plan exhibit-common-titles-2026-12-04
- `HVAC — Hydronics and Air Distribution` (rename) into `HVAC: Hydronics and Air Distribution`, plan exhibit-common-titles-2026-12-04
- `HVAC — Sheet Metal` (rename) into `HVAC: Sheet Metal`, plan exhibit-common-titles-2026-12-04
- `IBEW Power Lineman Apprenticeship — Journeyperson` (rename) into `IBEW Power Lineman Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `ICS 100 — Introduction to the Incident Command System` (rename) into `ICS 100: Introduction to the Incident Command System`, plan exhibit-common-titles-2026-12-04
- `ICS 300 — Intermediate Incident Command System` (rename) into `ICS 300: Intermediate Incident Command System`, plan exhibit-common-titles-2026-12-04
- `ICS 400 — Advanced Incident Command System` (rename) into `ICS 400: Advanced Incident Command System`, plan exhibit-common-titles-2026-12-04
- `ICS-200` (rename) into `ICS-200: Basic Incident Command System for Initial Response`, plan exhibit-common-titles-2026-12-04
- `Instructor I Instructional Methodology` (rename) into `Instructor 1 Instructional Methodology`, plan exhibit-common-titles-2026-12-04
- `Instructor II Instructional Development` (rename) into `Instructor 2 Instructional Development`, plan exhibit-common-titles-2026-12-04
- `Intensive Reading, Writing, and Reasoning` (rename) into `ESL Intensive Reading, Writing, and Reasoning`, plan exhibit-common-titles-2026-12-04
- `International Master's Thesis — English` (rename) into `International Master's Thesis: English`, plan exhibit-common-titles-2026-12-04
- `Intro to Process Technology` (rename) into `Introduction to Process Technology`, plan exhibit-common-titles-2026-12-04
- `Introduction to Baking & Pastry` (rename) into `Introduction to Baking and Pastry`, plan exhibit-common-titles-2026-12-04
- `Investigative Report Writing for the Public Safety Professional` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — Saturday Classes` (rename) into `Iron Workers Apprenticeship: Saturday Classes`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Cranes` (rename) into `Ironworker Apprenticeship: Cranes`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Detailing` (rename) into `Ironworker Apprenticeship: Detailing`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — General Rigging` (rename) into `Ironworker Apprenticeship: General Rigging`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Ironworker History` (rename) into `Ironworker Apprenticeship: Ironworker History`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Lead Hazard` (rename) into `Ironworker Apprenticeship: Lead Hazard`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Mixed Base` (rename) into `Ironworker Apprenticeship: Mixed Base`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — OSHA 30 and Extension Review` (rename) into `Ironworker Apprenticeship: OSHA 30 and Extension Review`, plan exhibit-common-titles-2026-12-04
- `JST Military Training — Computer Applications` (rename) into `JST Military Training: Computer Applications`, plan exhibit-common-titles-2026-12-04
- `JST Military Training — Introduction to Programming` (rename) into `JST Military Training: Introduction to Programming`, plan exhibit-common-titles-2026-12-04
- `LA City Certified Welder — AWS D1.1 SMAW` (rename) into `LA City Certified Welder: AWS D1.1 SMAW`, plan exhibit-common-titles-2026-12-04
- `Lifting and Bracing Safety — Lifting Awareness` (rename) into `Lifting and Bracing Safety: Lifting Awareness`, plan exhibit-common-titles-2026-12-04
- `Light Gage Welding — LAC` (rename) into `Light Gage Welding: LAC`, plan exhibit-common-titles-2026-12-04
- `Microsoft Certified Solutions Associate (MCSA) — Windows Server` (rename) into `Microsoft Certified Solutions Associate (MCSA): Windows Server`, plan exhibit-common-titles-2026-12-04
- `Microsoft Certified: Azure Administrator Associate` (merge) into `Microsoft Certified: Azure Administrator Associate (AZ-104)`, plan exhibit-common-titles-2026-12-04
- `Microsoft Excel Beginning` (merge) into `Microsoft Excel 1`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Access` (rename) into `Microsoft Office Specialist: Access`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Access Expert` (rename) into `Microsoft Office Specialist: Access Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Associate` (rename) into `Microsoft Office Specialist: Associate`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Excel` (rename) into `Microsoft Office Specialist: Excel`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Excel Expert` (rename) into `Microsoft Office Specialist: Excel Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Excel Expert and Access Expert (Office 2019)` (rename) into `Microsoft Office Specialist: Excel Expert and Access Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Excel or Excel Expert` (rename) into `Microsoft Office Specialist: Excel or Excel Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Expert` (rename) into `Microsoft Office Specialist: Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Outlook` (rename) into `Microsoft Office Specialist: Outlook`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — PowerPoint` (rename) into `Microsoft Office Specialist: PowerPoint`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Word` (rename) into `Microsoft Office Specialist: Word`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Word Expert` (rename) into `Microsoft Office Specialist: Word Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Office Specialist — Word or Word Expert` (rename) into `Microsoft Office Specialist: Word or Word Expert`, plan exhibit-common-titles-2026-12-04
- `Microsoft Word Beginning` (merge) into `Microsoft Word 1`, plan exhibit-common-titles-2026-12-04
- `Microsoft Word Intermediate` (merge) into `Microsoft Word 2`, plan exhibit-common-titles-2026-12-04
- `Medical Surgical Nursing — Older Adult` (rename) into `Medical Surgical Nursing: Older Adult`, plan exhibit-common-titles-2026-12-04
- `mergency Medical Technician-Paramedic-Didactic` (rename) into `Emergency Medical Technician-Paramedic-Didactic`, plan exhibit-common-titles-2026-12-04
- `Military Tactical Wheeled Vehicle – Chassis (ASE MIL4)` (rename) into `Military Tactical Wheeled Vehicle: Chassis (ASE MIL4)`, plan exhibit-common-titles-2026-12-04
- `Military Tactical Wheeled Vehicle – Drive Train (ASE MIL3)` (rename) into `Military Tactical Wheeled Vehicle: Drive Train (ASE MIL3)`, plan exhibit-common-titles-2026-12-04
- `Military Tactical Wheeled Vehicle – Electrical/Electronic Systems (ASE MIL6)` (rename) into `Military Tactical Wheeled Vehicle: Electrical/Electronic Systems (ASE MIL6)`, plan exhibit-common-titles-2026-12-04
- `Military Tactical Wheeled Vehicle – Heating, Ventilation and Air Conditioning (ASE MIL7)` (rename) into `Military Tactical Wheeled Vehicle: Heating, Ventilation and Air Conditioning (ASE MIL7)`, plan exhibit-common-titles-2026-12-04
- `MSSC Certified Production Technician (CPT) — Machinist` (rename) into `MSSC Certified Production Technician (CPT): Machinist`, plan exhibit-common-titles-2026-12-04
- `NWCG S-339 — Division/Group Supervisor (All-Risk)` (rename) into `NWCG S-339: Division/Group Supervisor (All-Risk)`, plan exhibit-common-titles-2026-12-04
- `Open Water Rescuer — Basic` (rename) into `Open Water Rescuer: Basic`, plan exhibit-common-titles-2026-12-04
- `OSHA 035 — General Industry Outreach (30-hour)` (rename) into `OSHA 035: General Industry Outreach (30-hour)`, plan exhibit-common-titles-2026-12-04
- `OSHA 30 — Construction Industry Outreach (30-hour)` (rename) into `OSHA 30: Construction Industry Outreach (30-hour)`, plan exhibit-common-titles-2026-12-04
- `OSHA 30 — General Industry` (rename) into `OSHA 30: General Industry`, plan exhibit-common-titles-2026-12-04
- `Payroll 101 — Foundations of Payroll Certificate` (rename) into `Payroll 101: Foundations of Payroll Certificate`, plan exhibit-common-titles-2026-12-04
- `NWCG Wildland Fire Certifications (S-110 / IS-700 / IS-800 / P-101 / FI-110 / ICS-300 bundle)` (rename) into `NWCG Wildland Fire Certifications (S-110 IS-700/IS-800/P-101/FI-110/ICS-300 Bundle)`, plan exhibit-common-titles-2026-12-04
- `NWCG Wildland Fire Certifications (S-130 / S-219 / S-230 / S-231 / S-270 bundle)` (rename) into `NWCG Wildland Fire Certifications (S-130/S-219/S-230/S-231/S-270 Bundle)`, plan exhibit-common-titles-2026-12-04
- `NWCG Wildland Fire Certifications (S-130/S-230/S-231/S-270)` (rename) into `NWCG Wildland Fire Certifications (S-130/S-230/S-231/S-270 Bundle)`, plan exhibit-common-titles-2026-12-04
- `NWCG Wildland Fire Certifications (S-190 / S-290 / ICS-100 / ICS-700 bundle)` (merge) into `NWCG Wildland Fire Certifications (S-190/S-290/ICS-100/ICS-700 Bundle)`, plan exhibit-common-titles-2026-12-04
- `PCAP — Certified Associate in Python Programming` (rename) into `PCAP: Certified Associate in Python Programming`, plan exhibit-common-titles-2026-12-04
- `Principles & Procedures of the Justice System (Administration of Justice 4)` (rename) into `Principles and Procedures of the Justice System (Administration of Justice 4)`, plan exhibit-common-titles-2026-12-04
- `Print Reading — Digital Application Advanced` (rename) into `Print Reading: Digital Application Advanced`, plan exhibit-common-titles-2026-12-04
- `Print Reading — Digital Planning Advanced` (rename) into `Print Reading: Digital Planning Advanced`, plan exhibit-common-titles-2026-12-04
- `Print Reading — Specifications` (rename) into `Print Reading: Specifications`, plan exhibit-common-titles-2026-12-04
- `Print Reading — Symbols` (rename) into `Print Reading: Symbols`, plan exhibit-common-titles-2026-12-04
- `PSYC C1000: Introduction to Psychology` (merge) into `Introduction to Psychology`, plan exhibit-common-titles-2026-12-04
- `Remote Sensing & Digital Image Processing` (rename) into `Remote Sensing and Digital Image Processing`, plan exhibit-common-titles-2026-12-04
- `Research Methods & Statistics in Criminal Justice` (rename) into `Research Methods and Statistics in Criminal Justice`, plan exhibit-common-titles-2026-12-04
- `S-130 — Firefighter Training` (rename) into `S-130: Firefighter Training`, plan exhibit-common-titles-2026-12-04
- `Public Speaking (COMM C1000)` (merge) into `Public Speaking`, plan exhibit-common-titles-2026-12-04
- `Tax Accounting — Business Entities` (rename) into `Tax Accounting: Business Entities`, plan exhibit-common-titles-2026-12-04
- `Tax Accounting — Individuals` (rename) into `Tax Accounting: Individuals`, plan exhibit-common-titles-2026-12-04
- `Theatre Design — Lighting` (rename) into `Theatre Design: Lighting`, plan exhibit-common-titles-2026-12-04
- `Theatre Practicum — Technical Theatre in Production` (rename) into `Theatre Practicum: Technical Theatre in Production`, plan exhibit-common-titles-2026-12-04
- `Report Writing for Public Safety Personnel` (merge) into `Investigative report writing for public safety personnel`, plan exhibit-common-titles-2026-12-04
- `Tool and Equipment Applications — Emergency Response Procedures` (rename) into `Tool and Equipment Applications: Emergency Response Procedures`, plan exhibit-common-titles-2026-12-04
- `Tool and Equipment Applications — Fall Protection` (rename) into `Tool and Equipment Applications: Fall Protection`, plan exhibit-common-titles-2026-12-04
- `UA Local 342 Plumbers and Pipefitters Apprenticeship — SHME 150` (rename) into `UA Local 342 Plumbers and Pipefitters Apprenticeship: SHME 150`, plan exhibit-common-titles-2026-12-04
- `S-290 — Intermediate Wildland Fire Behavior` (merge) into `Intermediate Wildland Fire Behavior (S-290)`, plan exhibit-common-titles-2026-12-04
- `Veterinary Assistance & Nursing: Emergency Procedures` (rename) into `Veterinary Assistance and Nursing: Emergency Procedures`, plan exhibit-common-titles-2026-12-04
- `Solid Modeling, Assemblies and Two Dimensional (2D) Drawings` (rename) into `SolidWorks Modeling, Assemblies, and 2D Drawings`, plan exhibit-common-titles-2026-12-04
- `Solidworks Advanced Solid Modeling` (rename) into `SolidWorks Modeling 3`, plan exhibit-common-titles-2026-12-04
- `Solidworks Intermediate Solid Modeling` (rename) into `SolidWorks Modeling 2`, plan exhibit-common-titles-2026-12-04
- `Work-Based Learning — Computer Information Systems` (rename) into `Work-Based Learning: Computer Information Systems`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Year 1` (rename) into `IBEW Electrician Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Year 2` (rename) into `IBEW Electrician Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Year 3` (rename) into `IBEW Electrician Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Year 4` (rename) into `IBEW Electrician Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `IBEW Electrician Apprenticeship — Year 5` (rename) into `IBEW Electrician Apprenticeship: Year 5`, plan exhibit-common-titles-2026-12-04
- `IBEW Residential and Inside Wireman Apprenticeship — Journeyperson` (rename) into `IBEW Residential and Inside Wireman Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `IBEW Residential Wireman Apprenticeship — Journeyperson` (rename) into `IBEW Residential Wireman Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Level 1` (rename) into `Ironworker Apprenticeship: Level 1`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Level 2` (rename) into `Ironworker Apprenticeship: Level 2`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Level 3` (rename) into `Ironworker Apprenticeship: Level 3`, plan exhibit-common-titles-2026-12-04
- `Plumbers and Pipefitters Welder Apprenticeship — Journeyperson` (rename) into `Plumbers and Pipefitters Welder Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `Plumbers and Pipefitters Welder Apprenticeship — Level 2` (rename) into `Plumbers and Pipefitters Welder Apprenticeship: Level 2`, plan exhibit-common-titles-2026-12-04
- `Plumbers and Pipefitters Welder Apprenticeship — Level 3` (rename) into `Plumbers and Pipefitters Welder Apprenticeship: Level 3`, plan exhibit-common-titles-2026-12-04
- `Plumbers and Pipefitters Welder Apprenticeship — Level 4` (rename) into `Plumbers and Pipefitters Welder Apprenticeship: Level 4`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Service Technician Apprenticeship — Year 1` (rename) into `Sheet Metal Service Technician Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Service Technician Apprenticeship — Year 2` (rename) into `Sheet Metal Service Technician Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Service Technician Apprenticeship — Year 3` (rename) into `Sheet Metal Service Technician Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `Sheet Metal Service Technician Apprenticeship — Year 4` (rename) into `Sheet Metal Service Technician Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Journeyperson` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Journeyperson`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Level 1` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Level 1`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Level 2` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Level 2`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Level 3` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Level 3`, plan exhibit-common-titles-2026-12-04
- `UA Plumbers and Pipefitters Apprenticeship — Level 4` (rename) into `UA Plumbers and Pipefitters Apprenticeship: Level 4`, plan exhibit-common-titles-2026-12-04
- `UA Plumbing Technology Apprenticeship — Year 1` (rename) into `UA Plumbing Technology Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `UA Plumbing Technology Apprenticeship — Year 2` (rename) into `UA Plumbing Technology Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `UA Plumbing Technology Apprenticeship — Year 3` (rename) into `UA Plumbing Technology Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `UA Plumbing Technology Apprenticeship — Year 4` (rename) into `UA Plumbing Technology Apprenticeship: Year 4`, plan exhibit-common-titles-2026-12-04
- `UA Refrigeration Service Technician Apprenticeship — Level 1` (rename) into `UA Refrigeration Service Technician Apprenticeship: Level 1`, plan exhibit-common-titles-2026-12-04
- `UA Refrigeration Service Technician Apprenticeship — Level 2` (rename) into `UA Refrigeration Service Technician Apprenticeship: Level 2`, plan exhibit-common-titles-2026-12-04
- `UA Refrigeration Service Technician Apprenticeship — Level 3` (rename) into `UA Refrigeration Service Technician Apprenticeship: Level 3`, plan exhibit-common-titles-2026-12-04
- `UA Refrigeration Service Technician Apprenticeship — Level 4` (rename) into `UA Refrigeration Service Technician Apprenticeship: Level 4`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter Apprenticeship — Level 1` (rename) into `UA Steamfitter Apprenticeship: Level 1`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter Apprenticeship — Level 2` (rename) into `UA Steamfitter Apprenticeship: Level 2`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter Apprenticeship — Level 3` (rename) into `UA Steamfitter Apprenticeship: Level 3`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitter Apprenticeship — Level 4` (rename) into `UA Steamfitter Apprenticeship: Level 4`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 1` (rename) into `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 2` (rename) into `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 3` (rename) into `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `Hazardous Waste Operations and Emergency Response (HAZWOPER) — Initial` (rename) into `Hazardous Waste Operations and Emergency Response (HAZWOPER): Initial`, plan exhibit-common-titles-2026-12-04
- `IBEW Power Lineman Apprenticeship — Year 1` (rename) into `IBEW Power Lineman Apprenticeship: Year 1`, plan exhibit-common-titles-2026-12-04
- `IBEW Power Lineman Apprenticeship — Year 2` (rename) into `IBEW Power Lineman Apprenticeship: Year 2`, plan exhibit-common-titles-2026-12-04
- `IBEW Power Lineman Apprenticeship — Year 3` (rename) into `IBEW Power Lineman Apprenticeship: Year 3`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H01` (rename) into `Iron Workers Apprenticeship: H01`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H08/H97` (rename) into `Iron Workers Apprenticeship: H08/H97`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H15` (rename) into `Iron Workers Apprenticeship: H15`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H20` (rename) into `Iron Workers Apprenticeship: H20`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H25` (rename) into `Iron Workers Apprenticeship: H25`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H28` (rename) into `Iron Workers Apprenticeship: H28`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H30` (rename) into `Iron Workers Apprenticeship: H30`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H36` (rename) into `Iron Workers Apprenticeship: H36`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H40` (rename) into `Iron Workers Apprenticeship: H40`, plan exhibit-common-titles-2026-12-04
- `Iron Workers Apprenticeship — H65/H70` (rename) into `Iron Workers Apprenticeship: H65/H70`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Post Tensioning 1` (rename) into `Ironworker Apprenticeship: Post Tensioning 1`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Post Tensioning 2` (rename) into `Ironworker Apprenticeship: Post Tensioning 2`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 1` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 1`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 3` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 3`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 4` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 4`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 5` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 5`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 6` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 6`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 7` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 7`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Reinforcing, Period 8` (rename) into `Ironworker Apprenticeship: Reinforcing, Period 8`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 1` (rename) into `Ironworker Apprenticeship: Structural, Period 1`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 2` (rename) into `Ironworker Apprenticeship: Structural, Period 2`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 3` (rename) into `Ironworker Apprenticeship: Structural, Period 3`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 4` (rename) into `Ironworker Apprenticeship: Structural, Period 4`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 5` (rename) into `Ironworker Apprenticeship: Structural, Period 5`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 6` (rename) into `Ironworker Apprenticeship: Structural, Period 6`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 7` (rename) into `Ironworker Apprenticeship: Structural, Period 7`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Structural, Period 8` (rename) into `Ironworker Apprenticeship: Structural, Period 8`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Welding 1` (rename) into `Ironworker Apprenticeship: Welding 1`, plan exhibit-common-titles-2026-12-04
- `Ironworker Apprenticeship — Welding 2` (rename) into `Ironworker Apprenticeship: Welding 2`, plan exhibit-common-titles-2026-12-04
- `LA City Certified Welder — AWS D1.1 FCAW` (rename) into `LA City Certified Welder: AWS D1.1 FCAW`, plan exhibit-common-titles-2026-12-04
- `LA City Certified Welder — AWS D1.1 FCAW-S` (rename) into `LA City Certified Welder: AWS D1.1 FCAW-S`, plan exhibit-common-titles-2026-12-04
- `LA City Certified Welder — AWS D1.8 FCAW-S` (rename) into `LA City Certified Welder: AWS D1.8 FCAW-S`, plan exhibit-common-titles-2026-12-04
- `Light Gage Welding — AWS A` (rename) into `Light Gage Welding: AWS A`, plan exhibit-common-titles-2026-12-04
- `Light Gage Welding — AWS B` (rename) into `Light Gage Welding: AWS B`, plan exhibit-common-titles-2026-12-04
- `Mechanical Systems Design & Evaluation 1` (rename) into `Mechanical Systems Design and Evaluation 1`, plan exhibit-common-titles-2026-12-04
- `Mechanical Systems Design & Evaluation 2` (rename) into `Mechanical Systems Design and Evaluation 2`, plan exhibit-common-titles-2026-12-04
- `OSHA 10 — Outreach (10-hour)` (rename) into `OSHA 10: Outreach (10-hour)`, plan exhibit-common-titles-2026-12-04
- `OSHA 30 — Outreach (30-hour)` (rename) into `OSHA 30: Outreach (30-hour)`, plan exhibit-common-titles-2026-12-04
- `Wildland Fire Certifications (C-190, C-290, ICS-100, ICS-700)` (merge) into `NWCG Wildland Fire Certifications (S-190/S-290/ICS-100/ICS-700 Bundle)`, plan exhibit-common-titles-2026-12-04
- HELD `ASE Bundle — A6 or T6 + L3` into `ASE Bundle: A6 or T6 + L3`, plan exhibit-common-titles-2026-12-04: a person saved another title for it: 'ASE Certificate Bundles: A6 or T6 + L3'

## Issuer of each folded title (preview, kb/fold_issuer.py)

Rule 1, reviewer: a person's explicit issuer in the group wins (newest on a disagreement). Rule 2, cert form: the target's issuer stays and a folded college record is dropped. Rule 3, additive.

- `2D CAD 1` (rule 3, additive)
- `2D Design 1` (rule 3, additive)
- `Adobe Photoshop 1` (rule 3, additive)
- `Agricultural Accounting` (rule 3, additive)
- `Agricultural Safety` (rule 3, additive)
- `Air Conditioning 1` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Air Conditioning Principles` (map@rccd.edu, 2026-07-08T18:42:23.858466+00:00)
- `Automotive Suspension, Steering and Alignment Systems` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: National Institute for Automotive Service Excellence (ASE) on `Automotive Suspension, Steering and Alignment Systems` (slee@cccco.edu, 2026-10-27T12:28:28.109828+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Automotive Suspension, Steering and Alignment` (slee@cccco.edu, 2026-10-27T12:28:28.815318+00:00)
- `Basic Automotive Systems` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Basic Automotive Systems` (map@rccd.edu, 2026-07-08T21:47:53.588919+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Basic Automotive Electrical System Fundamentals` (map@rccd.edu, 2026-07-08T21:51:21.054278+00:00)
- `Blueprint Reading 1` (rule 3, additive)
- `Brakes (ASE A5 Standards)` (rule 2b, taught to the standard)
- `CAL FIRE Ethical Leadership in the Classroom` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Ethical Leadership in the Classroom` (map@rccd.edu, 2026-07-08T22:54:20.963628+00:00)
- `CPR for Healthcare Providers` (rule 3, additive)
- `California Residential Code` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: International Code Council (ICC) on `California Residential Code` (map@rccd.edu, 2026-07-08T22:03:34.283887+00:00)
- `Certified Nurse Assistant (CNA)` (rule 3, additive)
- `Child Growth and Development` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Growth and Development of the Child` (map@rccd.edu, 2026-07-08T23:26:19.82754+00:00)
- `Computer Information Systems` (rule 3, additive)
- `Computer Network Fundamentals` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Computer Network Fundamentals` (map@rccd.edu, 2026-07-09T00:12:53.810442+00:00)
- `Creating Accessible Materials` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Creating Accessible Documents` (map@rccd.edu, 2026-07-08T22:28:09.643419+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Creating Accessible Media` (map@rccd.edu, 2026-07-08T22:28:18.674772+00:00)
- `Culinary Arts 1` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: Garden Grove High School on `Culinary Arts` (map@rccd.edu, 2026-07-08T22:31:29.518262+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Culinary Fundamentals` (map@rccd.edu, 2026-07-08T22:31:52.594126+00:00)
- `Database Server Administration` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Database Server Administration` (map@rccd.edu, 2026-07-08T22:33:32.583251+00:00)
- `ESL Academic Reading and Writing Advanced` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `ESL Academic Reading & Writing Advanced` (map@rccd.edu, 2026-07-08T18:02:34.02243+00:00)
- `ESL Exploring Culture through Academic Discourse 1` (rule 3, additive)
- `ESL Multiple Skills 1` (rule 3, additive)
- `Emergency Medical Responder` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: Fontana High School on `Emergency Medical Responder` (map@rccd.edu, 2026-07-08T22:49:09.292782+00:00)
- `Emergency Medical Technician` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: Fontana Adult School on `Emergency Medical Technician` (map@rccd.edu, 2026-07-08T22:49:33.033507+00:00)
- `Emergency Medical Technician Preparation` (rule 3, additive)
- `Engine Diagnosis and Repair` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: Local High School on `Engine Repair` (map@rccd.edu, 2026-07-08T22:51:03.026138+00:00)
- `Engine Performance (ASE A8 Standards)` (rule 2b, taught to the standard)
- `Engineering Design Graphics` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Engineering Design Graphics` (map@rccd.edu, 2026-07-08T22:51:12.947729+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Engineering Design and CAD` (map@rccd.edu, 2026-07-08T22:51:11.794874+00:00)
- `Exercise for Fitness` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Exercise for Fitness` (map@rccd.edu, 2026-07-09T00:12:53.810442+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Exercise for Fitness (Military)` (map@rccd.edu, 2026-07-09T00:40:10.051918+00:00)
- `FAA Private Pilot Certificate` (rule 3, additive)
- `FEMA IS-200 Basic Incident Command System for Initial Response` (rule 3, additive)
- `Figure Drawing 1` (rule 3, additive)
- `Fire Hydraulics and Water Supply` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Fire Hydraulics and Water Supply` (map@rccd.edu, 2026-07-08T22:59:00.223244+00:00)
- `Fire Inspector 1` (rule 3, additive)
- `Fire Inspector 1C` (rule 3, additive)
- `Fire Inspector 1D` (rule 3, additive)
- `Fire Instructor 2` (rule 3, additive)
- `Fire Officer 2` (rule 3, additive)
- `Fire Officer: Company Officer 2A` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California State Fire Training (SFT) on `Company Officer 2A: Human Resource Management for Company Officer` (slee@cccco.edu, 2026-10-27T12:28:27.283763+00:00)
- `Fire Officer: Company Officer 2B` (rule 3, additive)
- `Fire Officer: Company Officer 2C` (rule 3, additive)
- `Fire Officer: Company Officer 2D` (rule 3, additive)
- `Fire Officer: Company Officer 2E` (rule 3, additive)
- `Fire Protection Equipment and Systems` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Fire Protection Equipment and Systems` (map@rccd.edu, 2026-07-08T22:59:41.464522+00:00)
- `Firefighter 1` (rule 3, additive)
- `Firefighter 1 Academy` (rule 3, additive)
- `Firefighter 2` (rule 3, additive)
- `First Aid, CPR, and AED` (rule 3, additive)
- `Heating and Air Conditioning (ASE A7 Standards)` (rule 2b, taught to the standard)
- `Human Anatomy and Physiology 3` (rule 3, additive)
- `IBEW Sound and Communication Systems Installer Apprenticeship` (rule 3, additive)
- `Intermediate Wildland Fire Behavior (S-290)` (rule 3, additive)
- `Internship in Computer Science` (rule 3, additive)
- `Introduction to Automotive Service` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Automotive Service and Introduction` (map@rccd.edu, 2026-07-08T21:44:37.088875+00:00)
- `Introduction to Automotive Technology` (rule 3, additive)
- `Introduction to Gas Tungsten Arc Welding` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: American Welding Society (AWS) on `Introduction to Gas Tungsten Arc Welding (GTAW)` (map@rccd.edu, 2026-07-08T23:46:27.237092+00:00)
- `Introduction to Psychology` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Introduction to Psychology` (map@rccd.edu, 2026-07-08T23:51:57.425359+00:00)
- `Introduction to Wildland Fire Behavior (S-190)` (rule 3, additive)
- `Investigative report writing for public safety personnel` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Commission on Peace Officer Standards and Training (POST) on `Criminal Justice Report Writing` (map@rccd.edu, 2026-07-08T16:45:09.993247+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Investigative Report Writing` (map@rccd.edu, 2026-07-08T23:56:48.302981+00:00)
  - an older person-set issuer read as an ordinary record: California Commission on Peace Officer Standards and Training (POST) on `Report Writing for Peace Officers` (map@rccd.edu, 2026-07-08T16:45:11.24898+00:00)
- `Ironworker Apprenticeship: Reinforcing, Period 2` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: International Association of Bridge, Structural, Ornamental and Reinforcing Iron Workers on `Ironworker Apprenticeship — Reinforcing, Period 2` (map@rccd.edu, 2026-07-08T23:57:03.16831+00:00)
- `Microsoft Certified: Azure Administrator Associate (AZ-104)` (rule 3, additive)
- `Microsoft Excel 1` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: Microsoft on `Microsoft Excel 1` (map@rccd.edu, 2026-07-09T00:11:47.219124+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Microsoft Excel Beginning` (map@rccd.edu, 2026-07-08T21:56:45.10195+00:00)
- `Microsoft Office Specialist` (rule 3, additive)
- `Microsoft Word 1` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Microsoft Word Beginning` (map@rccd.edu, 2026-07-08T21:56:51.395698+00:00)
- `Microsoft Word 2` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Microsoft Word Intermediate` (map@rccd.edu, 2026-07-08T23:34:05.554651+00:00)
- `NCCER Welding Level 1` (rule 3, additive)
- `NCCER Welding Level 2` (rule 3, additive)
- `NWCG Wildland Fire Certifications (S-190/S-290/ICS-100/ICS-700 Bundle)` (rule 3, additive)
- `Nursing Fundamentals` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Fundamentals of Nursing` (map@rccd.edu, 2026-07-08T23:20:00.386235+00:00)
- `OSHA Safety Training` (rule 3, additive)
- `Personal Health and Wellness` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Personal Health and Wellness` (map@rccd.edu, 2026-07-08T23:27:18.871941+00:00)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Personal Health and Wellness (Military)` (map@rccd.edu, 2026-07-09T00:41:09.552198+00:00)
- `Personal Training` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Personal Training Certification` (map@rccd.edu, 2026-07-09T00:12:53.810442+00:00)
- `Principles of Management Leadership` (rule 3, additive)
- `Public Speaking` (rule 3, additive)
  - an older person-set issuer read as an ordinary record: California Community Colleges on `Fundamentals of Public Speaking` (map@rccd.edu, 2026-07-08T23:20:09.495209+00:00)
- `Residential Electrician Journeyman Certificate` (rule 3, additive)
- `Survey of Human Anatomy and Physiology` (rule 3, additive)
- `Suspension and Steering (ASE A4 Standards)` (rule 2b, taught to the standard)
- `United States History to 1877` (rule 3, additive)

## Clean renames (would land on apply)

| Old unified_title | → | New unified_title | raw_titles | articulations | credentials.json |
|---|---|---|---:|---:|---|
| `2-D Foundations` | → | `2D Foundations` | 1 | 0 | ✓ |
| `2D Design` | → | `2D Design 1` | 1 | 0 | ✓ |
| `3D Animation` | → | `3D Animation 1` | 1 | 2 | ✓ |
| `3D Animation Intermediate` | → | `3D Animation 2` | 1 | 2 | ✓ |
| `3D Solid Modeling 1` | → | `SolidWorks Modeling 1` | 1 | 0 | ✓ |
| `ACSM Certified Personal Trainer (ACSM-CPT)` | → | `ACSM Certified Personal Trainer (CPT)` | 1 | 0 | ✓ |
| `AI (Artificial Intelligence) in the Workplace` | → | `Artificial Intelligence in the Workplace` | 2 | 0 | ✓ |
| `AP 2-D Art and Design` | → | `AP 2D Art and Design` | 22 | 10 | ✓ |
| `ASE A1 — Engine Repair` | → | `ASE A1: Engine Repair` | 15 | 26 | ✓ |
| `ASE A2 — Automatic Transmission/Transaxle` | → | `ASE A2: Automatic Transmission/Transaxle` | 13 | 20 | ✓ |
| `ASE A3 — Manual Drive Train and Axles` | → | `ASE A3: Manual Drive Train and Axles` | 11 | 23 | ✓ |
| `ASE A4 — Suspension and Steering` | → | `ASE A4: Suspension and Steering` | 13 | 19 | ✓ |
| `ASE A5 — Brakes` | → | `ASE A5: Brakes` | 15 | 23 | ✓ |
| `ASE A6 — Electrical/Electronic Systems` | → | `ASE A6: Electrical/Electronic Systems` | 21 | 30 | ✓ |
| `ASE A7 — Heating and Air Conditioning` | → | `ASE A7: Heating and Air Conditioning` | 14 | 16 | ✓ |
| `ASE A8 — Engine Performance` | → | `ASE A8: Engine Performance` | 13 | 16 | ✓ |
| `ASE A9 — Light Vehicle Diesel Engines` | → | `ASE A9: Light Vehicle Diesel Engines` | 9 | 10 | ✓ |
| `ASE C1 or G1 — Service Consultant or Auto Maintenance and Light Repair` | → | `ASE C1 or G1: Service Consultant or Auto Maintenance and Light Repair` | 2 | 5 | ✓ |
| `ASE C1 — Service Consultant` | → | `ASE C1: Service Consultant` | 1 | 1 | ✓ |
| `ASE F1 — Alternate Fuels (CNG Light Vehicles)` | → | `ASE F1: Alternate Fuels (CNG Light Vehicles)` | 2 | 3 | ✓ |
| `ASE G1 — Auto Maintenance and Light Repair` | → | `ASE G1: Auto Maintenance and Light Repair` | 6 | 15 | ✓ |
| `ASE L1 — Advanced Engine Performance Specialist` | → | `ASE L1: Advanced Engine Performance Specialist` | 10 | 12 | ✓ |
| `ASE L3 — Light Duty Hybrid/Electric Vehicle Specialist` | → | `ASE L3: Light Duty Hybrid/Electric Vehicle Specialist` | 11 | 11 | ✓ |
| `ASE L4 — Advanced Driver Assistance Systems (ADAS) Specialist` | → | `ASE L4: Advanced Driver Assistance Systems (ADAS) Specialist` | 1 | 1 | ✓ |
| `ASE T8 — Preventive Maintenance Inspection` | → | `ASE T8: Preventive Maintenance Inspection` | 2 | 1 | ✓ |
| `ASE xEV — Electrified Vehicle Safety` | → | `ASE xEV: Electrified Vehicle Safety` | 1 | 0 | ✓ |
| `ASME BPVC Section IX Pipe Welder Qualification — GMAW & FCAW` | → | `ASME BPVC Section IX Pipe Welder Qualification: GMAW and FCAW` | 1 | 1 | ✓ |
| `ASME BPVC Section IX Pipe Welder Qualification — GTAW` | → | `ASME BPVC Section IX Pipe Welder Qualification: GTAW` | 1 | 1 | ✓ |
| `ASME BPVC Section IX Pipe Welder Qualification — SMAW` | → | `ASME BPVC Section IX Pipe Welder Qualification: SMAW` | 1 | 1 | ✓ |
| `ASME BPVC Section IX — FCAW Welder Qualification` | → | `ASME BPVC Section IX Welder Qualification: FCAW` | 2 | 8 | ✓ |
| `ASME BPVC Section IX — GMAW Welder Qualification` | → | `ASME BPVC Section IX Welder Qualification: GMAW` | 2 | 6 | ✓ |
| `ASME BPVC Section IX — GTAW Welder Qualification` | → | `ASME BPVC Section IX Welder Qualification: GTAW` | 2 | 7 | ✓ |
| `ASME BPVC Section IX — SMAW Welder Qualification` | → | `ASME BPVC Section IX Welder Qualification: SMAW` | 2 | 12 | ✓ |
| `ASNT Level 1 — Infrared and Thermal Testing` | → | `ASNT Level 1: Infrared and Thermal Testing` | 1 | 0 | ✓ |
| `AWS B2.2/B2.2M Brazing Performance Qualification` | → | `AWS B2.2/B2.2M Brazing Performance Welder Qualification` | 1 | 0 | ✓ |
| `AWS Certified Developer — Associate` | → | `AWS Certified Developer: Associate` | 1 | 1 | ✓ |
| `AWS Certified Solutions Architect — Associate` | → | `AWS Certified Solutions Architect: Associate` | 2 | 5 | ✓ |
| `AWS D1.1 Structural Welding Certification — FCAW (E71T-8)` | → | `AWS D1.1 Structural Welding Certification: FCAW (E71T-8)` | 1 | 3 | ✓ |
| `AWS D1.1 Structural Welding Certification — SMAW (E7018)` | → | `AWS D1.1 Structural Welding Certification: SMAW (E7018)` | 1 | 3 | ✓ |
| `AWS Welder Qualification — D1.1/D1.3/D17.1` | → | `AWS Welder Qualification: D1.1/D1.3/D17.1` | 1 | 1 | ✓ |
| `Adobe Certified Professional — Acrobat` | → | `Adobe Certified Professional: Acrobat` | 1 | 1 | ✓ |
| `Adobe Certified Professional — Visual Design (Photoshop)` | → | `Adobe Certified Professional: Visual Design (Photoshop)` | 3 | 2 | ✓ |
| `Adult CPR & Standard First Aid` | → | `Adult CPR and Standard First Aid` | 1 | 0 | ✓ |
| `Adv ESL: Writing and Grammar` | → | `ESL Writing and Grammar Advanced` | 1 | 0 | ✓ |
| `Air Conditioning Fundamentals` | → | `Air Conditioning 1` | 1 | 0 | ✓ |
| `Air Conditioning Intermediate` | → | `Air Conditioning 2` | 1 | 1 | ✓ |
| `Apprenticeship  Chassis Lab` | → | `Apprenticeship Chassis Lab` | 1 | 0 | ✓ |
| `Arc & Gas Welding` | → | `Arc and Gas Welding` | 4 | 3 | ✓ |
| `Architecture and Green Design: Implementation using AutoCAD` | → | `Architecture and Green Design: Implementation Using AutoCAD` | 1 | 1 | ✓ |
| `Army Child and Youth Services — Child Development` | → | `Army Child and Youth Services: Child Development` | 1 | 0 | ✓ |
| `Army MOS 31B — Military Police (Skill Levels 30–40)` | → | `Army MOS 31B: Military Police (Skill Levels 30–40)` | 1 | 0 | ✓ |
| `Auto Electrical/Electronic Systems (ASE A6 standards)` | → | `Automotive Electrical/Electronic Systems (ASE A6 Standards)` | 3 | 0 | ✓ |
| `Autodesk Certified User and Professional — AutoCAD` | → | `Autodesk Certified User and Professional: AutoCAD` | 1 | 1 | ✓ |
| `Autodesk Certified User and Professional — Revit Architecture` | → | `Autodesk Certified User and Professional: Revit Architecture` | 1 | 1 | ✓ |
| `Automatic Transmission/Transaxle (ASE A2)` | → | `Automatic Transmission/Transaxle (ASE A2 Standards)` | 1 | 0 | ✓ |
| `Automotive Maintenance & Light Repair` | → | `Automotive Maintenance and Light Repair` | 4 | 4 | ✓ |
| `Automotive Technology (AUTO INTL)` | → | `Introduction to Automotive Technology Lab` | 1 | 0 | ✓ |
| `Basic Refrigeration & AC Lab` | → | `Basic Refrigeration and AC Lab` | 1 | 24 | ✓ |
| `Basic Wildland Firefighter (S-130/S-190)` | → | `Basic Wildland Firefighter (S-130/S-190 Bundle)` | 1 | 1 | ✓ |
| `Behavorial Health & Cancer Awareness 2A First-Level Supervisor` | → | `Behavioral Health and Cancer Awareness 2A First-Level Supervisor` | 1 | 0 | ✓ |
| `Biology and Human Anatomy & Physiology Honors` | → | `Biology and Human Anatomy and Physiology Honors` | 1 | 1 | ✓ |
| `Biology, Human Anatomy & Physiology` | → | `Biology, Human Anatomy and Physiology` | 1 | 1 | ✓ |
| `Boatworks 101 — Yacht Propulsion Systems` | → | `Boatworks 101: Yacht Propulsion Systems` | 1 | 1 | ✓ |
| `Brakes (ASE A5 standards)` | → | `Brakes (ASE A5 Standards)` | 7 | 3 | ✓ |
| `Building Automation System (BAS) Certification — Manufacturer and Vendor` | → | `Building Automation System (BAS) Certification: Manufacturer and Vendor` | 1 | 0 | ✓ |
| `CAD, Rendering & Animation Advanced` | → | `CAD, Rendering and Animation Advanced` | 1 | 1 | ✓ |
| `CAL-OSHA 30-Hour Construction Industry Training for Electrical & Electronics Technology` | → | `CAL-OSHA 30-Hour Construction Industry Training for Electrical and Electronics Technology` | 1 | 1 | ✓ |
| `CCDET Clean Truck-Check & HD Safety and Pollution Certifications` | → | `CCDET Clean Truck-Check and HD Safety and Pollution Certifications` | 1 | 2 | ✓ |
| `CLP — C Certified Professional Programmer` | → | `CLP: C Certified Professional Programmer` | 2 | 1 | ✓ |
| `CPE — C++ Certified Entry Level Programmer` | → | `CPE: C++ Certified Entry Level Programmer` | 1 | 0 | ✓ |
| `CPP — C++ Certified Professional Programmer` | → | `CPP: C++ Certified Professional Programmer` | 2 | 1 | ✓ |
| `Carpenters Apprenticeship — Acoustical Installer` | → | `Carpenters Apprenticeship: Acoustical Installer` | 3 | 38 | ✓ |
| `Carpenters Apprenticeship — Acoustical Installer Year 1` | → | `Carpenters Apprenticeship: Acoustical Installer Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Acoustical Installer Year 2` | → | `Carpenters Apprenticeship: Acoustical Installer Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Acoustical Installer Year 3` | → | `Carpenters Apprenticeship: Acoustical Installer Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Acoustical Installer Year 4` | → | `Carpenters Apprenticeship: Acoustical Installer Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Acoustical Journeyperson` | → | `Carpenters Apprenticeship: Acoustical Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Cabinetmaker` | → | `Carpenters Apprenticeship: Cabinetmaker` | 2 | 0 | ✓ |
| `Carpenters Apprenticeship — Cabinetmaker Year 1` | → | `Carpenters Apprenticeship: Cabinetmaker Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Cabinetmaker Year 2` | → | `Carpenters Apprenticeship: Cabinetmaker Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Cabinetmaker Year 3` | → | `Carpenters Apprenticeship: Cabinetmaker Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Cabinetmaker Year 4` | → | `Carpenters Apprenticeship: Cabinetmaker Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter` | → | `Carpenters Apprenticeship: Carpenter` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter Journeyperson` | → | `Carpenters Apprenticeship: Carpenter Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter Year 1` | → | `Carpenters Apprenticeship: Carpenter Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter Year 2` | → | `Carpenters Apprenticeship: Carpenter Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter Year 3` | → | `Carpenters Apprenticeship: Carpenter Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Carpenter Year 4` | → | `Carpenters Apprenticeship: Carpenter Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall Applicator` | → | `Carpenters Apprenticeship: Drywall Applicator` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall and Lather Journeyperson` | → | `Carpenters Apprenticeship: Drywall and Lather Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall and Lather Year 1` | → | `Carpenters Apprenticeship: Drywall and Lather Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall and Lather Year 2` | → | `Carpenters Apprenticeship: Drywall and Lather Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall and Lather Year 3` | → | `Carpenters Apprenticeship: Drywall and Lather Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Drywall and Lather Year 4` | → | `Carpenters Apprenticeship: Drywall and Lather Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Hardwood Floor Layer` | → | `Carpenters Apprenticeship: Hardwood Floor Layer` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Hardwood Floor Layer Journeyperson` | → | `Carpenters Apprenticeship: Hardwood Floor Layer Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Hardwood Floor Layer Level 1` | → | `Carpenters Apprenticeship: Hardwood Floor Layer Level 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Hardwood Floor Layer Level 2` | → | `Carpenters Apprenticeship: Hardwood Floor Layer Level 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Hardwood Floor Layer Level 3` | → | `Carpenters Apprenticeship: Hardwood Floor Layer Level 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Insulation Installer Year 1` | → | `Carpenters Apprenticeship: Insulation Installer Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Insulation Installer Year 2` | → | `Carpenters Apprenticeship: Insulation Installer Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Insulation Installer Year Journeyperson` | → | `Carpenters Apprenticeship: Insulation Installer Year Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Insulator` | → | `Carpenters Apprenticeship: Insulator` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Millwright` | → | `Carpenters Apprenticeship: Millwright` | 4 | 44 | ✓ |
| `Carpenters Apprenticeship — Millwright Year 1` | → | `Carpenters Apprenticeship: Millwright Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Millwright Year 2` | → | `Carpenters Apprenticeship: Millwright Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Millwright Year 3` | → | `Carpenters Apprenticeship: Millwright Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Millwright Year 4` | → | `Carpenters Apprenticeship: Millwright Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Modular Installer` | → | `Carpenters Apprenticeship: Modular Installer` | 2 | 0 | ✓ |
| `Carpenters Apprenticeship — Modular System Installer Year 1` | → | `Carpenters Apprenticeship: Modular System Installer Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Pile Driver` | → | `Carpenters Apprenticeship: Pile Driver` | 2 | 0 | ✓ |
| `Carpenters Apprenticeship — Pile Driver Year 1` | → | `Carpenters Apprenticeship: Pile Driver Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Pile Driver Year 2` | → | `Carpenters Apprenticeship: Pile Driver Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Pile Driver Year 3` | → | `Carpenters Apprenticeship: Pile Driver Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Pile Driver Year 4` | → | `Carpenters Apprenticeship: Pile Driver Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector` | → | `Carpenters Apprenticeship: Scaffold Erector` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector Journeyperson` | → | `Carpenters Apprenticeship: Scaffold Erector Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector Year 1` | → | `Carpenters Apprenticeship: Scaffold Erector Year 1` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector Year 2` | → | `Carpenters Apprenticeship: Scaffold Erector Year 2` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector Year 3` | → | `Carpenters Apprenticeship: Scaffold Erector Year 3` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Scaffold Erector Year 4` | → | `Carpenters Apprenticeship: Scaffold Erector Year 4` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Shingler` | → | `Carpenters Apprenticeship: Shingler` | 1 | 0 | ✓ |
| `Carpenters Apprenticeship — Shingler Journeyperson` | → | `Carpenters Apprenticeship: Shingler Journeyperson` | 1 | 0 | ✓ |
| `Carpenters Training Committee for Northern California Apprenticeship — CARP 707` | → | `Carpenters Training Committee for Northern California Apprenticeship: CARP 707` | 1 | 2 | ✓ |
| `Carpenters Training Committee for Northern California Apprenticeship — CARP 710` | → | `Carpenters Training Committee for Northern California Apprenticeship: CARP 710` | 1 | 2 | ✓ |
| `Carpenters Training Committee for Northern California Apprenticeship — CARP 713` | → | `Carpenters Training Committee for Northern California Apprenticeship: CARP 713` | 1 | 2 | ✓ |
| `Center for Financial Training (CFT) — Human Relations` | → | `Center for Financial Training (CFT): Human Relations` | 1 | 1 | ✓ |
| `Center for Financial Training (CFT) — Human Resources Management` | → | `Center for Financial Training (CFT): Human Resources Management` | 2 | 1 | ✓ |
| `Center for Financial Training (CFT) — Management` | → | `Center for Financial Training (CFT): Management` | 1 | 1 | ✓ |
| `Center for Financial Training (CFT) — Marketing` | → | `Center for Financial Training (CFT): Marketing` | 1 | 1 | ✓ |
| `Center for Financial Training (CFT) — Supervision` | → | `Center for Financial Training (CFT): Supervision` | 1 | 1 | ✓ |
| `Certified Nurse Assistant (CNA) Certification` | → | `Certified Nurse Assistant (CNA)` | 2 | 1 | ✓ |
| `Chief Fire Officer 3A — Human Resource Management` | → | `Chief Fire Officer 3A: Human Resource Management` | 1 | 1 | ✓ |
| `Chief Fire Officer 3B — Budget and Fiscal Responsibilities` | → | `Chief Fire Officer 3B: Budget and Fiscal Responsibilities` | 1 | 1 | ✓ |
| `Chief Fire Officer 3C — General Administrative Functions` | → | `Chief Fire Officer 3C: General Administrative Functions` | 1 | 1 | ✓ |
| `Chief Fire Officer 3D — Emergency Service Delivery Responsibilities` | → | `Chief Fire Officer 3D: Emergency Service Delivery Responsibilities` | 1 | 1 | ✓ |
| `Cisco Networking Academy — Networking Essentials` | → | `Cisco Networking Academy: Networking Essentials` | 1 | 1 | ✓ |
| `Class Piano — Beginning 2` | → | `Class Piano: Beginning 2` | 1 | 0 | ✓ |
| `Commercial & Industrial Wiring` | → | `Commercial and Industrial Wiring` | 2 | 2 | ✓ |
| `Company Officer 2A — Human Resource Management` | → | `Fire Officer: Company Officer 2A` | 1 | 1 | ✓ |
| `Company Officer 2B — General Administrative Functions` | → | `Fire Officer: Company Officer 2B` | 1 | 1 | ✓ |
| `Company Officer 2C: Fire Inspections and Investigations for Company Officers` | → | `Fire Officer: Company Officer 2C` | 1 | 0 | ✓ |
| `Company Officer 2D — All Risk Command Operations` | → | `Fire Officer: Company Officer 2D` | 1 | 1 | ✓ |
| `Company Officer 2E: Wildland Incident Operations for Company Officers` | → | `Fire Officer: Company Officer 2E` | 1 | 0 | ✓ |
| `Computer Aided Manufacturing — Mastercam` | → | `Computer Aided Manufacturing: Mastercam` | 1 | 1 | ✓ |
| `Continuing Education Units (CEU) — San Marcos` | → | `Continuing Education Units (CEU): San Marcos` | 1 | 1 | ✓ |
| `Creating Accessible Documents` | → | `Creating Accessible Materials` | 1 | 1 | ✓ |
| `Creo and SolidWorks Intermediate` | → | `Creo and SolidWorks Modeling 2` | 1 | 2 | ✓ |
| `Criminal Justice Academy Fire Service Conditioning & Physical Agility Development` | → | `Criminal Justice Academy Fire Service Conditioning and Physical Agility Development` | 1 | 0 | ✓ |
| `Criminal Justice Report Writing` | → | `Investigative report writing for public safety personnel` | 1 | 1 | ✓ |
| `Culinary Arts` | → | `Culinary Arts 1` | 3 | 2 | ✓ |
| `Culinary Arts 201` | → | `Culinary Arts 3` | 1 | 0 | ✓ |
| `Culinary Arts Intermediate` | → | `Culinary Arts 2` | 1 | 2 | ✓ |
| `Culinary Arts Orientation & Techniques` | → | `Culinary Arts Orientation and Techniques` | 1 | 0 | ✓ |
| `Defense Language Proficiency Test (DLPT) — Chinese` | → | `Defense Language Proficiency Test (DLPT): Chinese` | 4 | 0 | ✓ |
| `Defense Language Proficiency Test (DLPT) — Russian` | → | `Defense Language Proficiency Test (DLPT): Russian` | 4 | 0 | ✓ |
| `Defense Language Proficiency Test (DLPT) — Spanish` | → | `Defense Language Proficiency Test (DLPT): Spanish` | 6 | 17 | ✓ |
| `Diagnostic Medical Sonography — Clinical Education 4` | → | `Diagnostic Medical Sonography: Clinical Education 4` | 1 | 0 | ✓ |
| `Diesel Engine Fuel Systems & Diagnosis` | → | `Diesel Engine Fuel Systems and Diagnosis` | 1 | 1 | ✓ |
| `Digital Photography Advanced` | → | `Digital Photography 3` | 1 | 1 | ✓ |
| `Digital Photography Beginning` | → | `Digital Photography 1` | 1 | 0 | ✓ |
| `Digital Photography Intermediate` | → | `Digital Photography 2` | 1 | 0 | ✓ |
| `Door and Door Frames — Layout and Frame` | → | `Door and Door Frames: Layout and Frame` | 1 | 1 | ✓ |
| `Drywall Applications — Production Drywall Hanging` | → | `Drywall Applications: Production Drywall Hanging` | 1 | 1 | ✓ |
| `ECON C2001: Principles of Microeconomics` | → | `Principles of Microeconomics` | 1 | 0 | ✓ |
| `ECON C2002: Principles of Macroeconomics` | → | `Principles of Macroeconomics` | 1 | 0 | ✓ |
| `EMT Certification — Inland Counties EMS Agency (ICEMA)` | → | `Emergency Medical Technician: Inland Counties EMS Agency (ICEMA)` | 1 | 2 | ✓ |
| `EMT Refresher Course` | → | `Emergency Medical Technician Refresher Course` | 1 | 1 | ✓ |
| `EMT-2 Certification` | → | `Emergency Medical Technician: EMT-2 Certification` | 1 | 3 | ✓ |
| `ESCO Master Specialist — Gas Heat` | → | `ESCO Master Specialist: Gas Heat` | 1 | 0 | ✓ |
| `ESCO Master Specialist — Heat Pump Installer and Heat Pump Service` | → | `ESCO Master Specialist: Heat Pump Installer and Heat Pump Service` | 1 | 0 | ✓ |
| `ESCO Master Specialist — Light Commercial Air Conditioning` | → | `ESCO Master Specialist: Light Commercial Air Conditioning` | 1 | 0 | ✓ |
| `ESCO Master Specialist — Light Commercial Refrigeration` | → | `ESCO Master Specialist: Light Commercial Refrigeration` | 1 | 0 | ✓ |
| `ESCO Master Specialist — Principles of Electrical and Refrigeration Theory` | → | `ESCO Master Specialist: Principles of Electrical and Refrigeration Theory` | 1 | 0 | ✓ |
| `ESL - Comprehensive 1` | → | `ESL Multiple Skills 1` | 1 | 0 | ✓ |
| `ESL - Comprehensive 5` | → | `ESL Multiple Skills 5` | 1 | 0 | ✓ |
| `ESL 108C` | → | `ESL Exploring Culture through Academic Discourse 1` | 1 | 0 | ✓ |
| `ESL Academic Reading & Writing Advanced` | → | `ESL Academic Reading and Writing Advanced` | 1 | 0 | ✓ |
| `Electrical Training Program — COMET` | → | `Electrical Training Program: COMET` | 1 | 0 | ✓ |
| `Electrical Training Program — Electric Vehicle` | → | `Electrical Training Program: Electric Vehicle` | 1 | 0 | ✓ |
| `Electrical/Electronic Systems (ASE A6)` | → | `Electrical/Electronic Systems (ASE A6 Standards)` | 1 | 0 | ✓ |
| `Electrician Certificate of Proficiency — Baldwin Park Adult & Community Education` | → | `Electrician Certificate of Proficiency: Baldwin Park Adult and Community Education` | 1 | 2 | ✓ |
| `Elevator Constructor Apprenticeship — Orientation` | → | `Elevator Constructor Apprenticeship: Orientation` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC100` | → | `Elevator Constructor Apprenticeship: RC100` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC200` | → | `Elevator Constructor Apprenticeship: RC200` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC300` | → | `Elevator Constructor Apprenticeship: RC300` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC400` | → | `Elevator Constructor Apprenticeship: RC400` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC500` | → | `Elevator Constructor Apprenticeship: RC500` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC600` | → | `Elevator Constructor Apprenticeship: RC600` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC700` | → | `Elevator Constructor Apprenticeship: RC700` | 1 | 1 | ✓ |
| `Elevator Constructor Apprenticeship — RC800` | → | `Elevator Constructor Apprenticeship: RC800` | 1 | 1 | ✓ |
| `Emergency Medical Response — CPR Pro and Healthcare Provider` | → | `Emergency Medical Response: CPR Pro and Healthcare Provider` | 2 | 2 | ✓ |
| `Engine Diagnosis & Repair` | → | `Engine Diagnosis and Repair` | 1 | 0 | ✓ |
| `Engine Performance (ASE A8 standards)` | → | `Engine Performance (ASE A8 Standards)` | 5 | 3 | ✓ |
| `Engine Performance Specialist (ASE L1) Advanced` | → | `Advanced Engine Performance Specialist (ASE L1 Standards)` | 1 | 0 | ✓ |
| `Engine Repair (ASE A1)` | → | `Engine Repair (ASE A1 Standards)` | 1 | 0 | ✓ |
| `Engineering & Design Advanced` | → | `Engineering Design Graphics Advanced` | 2 | 2 | ✓ |
| `Equipment Diagnosis & Repair` | → | `Equipment Diagnosis and Repair` | 1 | 1 | ✓ |
| `Exploring Culture through Academic Discourse 2` | → | `ESL Exploring Culture through Academic Discourse 2` | 1 | 0 | ✓ |
| `FAA Certified Flight Instructor — Instrument (CFII)` | → | `FAA Certified Flight Instructor: Instrument (CFII)` | 1 | 2 | ✓ |
| `FAA Mechanic Certificate — Airframe Rating` | → | `FAA Mechanic Certificate: Airframe Rating` | 4 | 54 | ✓ |
| `FAA Mechanic Certificate — Airframe and Powerplant (A&P)` | → | `FAA Mechanic Certificate: Airframe and Powerplant (A&P)` | 3 | 8 | ✓ |
| `FAA Mechanic Certificate — Airframe or Powerplant Rating` | → | `FAA Mechanic Certificate: Airframe or Powerplant Rating` | 1 | 7 | ✓ |
| `FAA Mechanic Certificate — Powerplant Rating` | → | `FAA Mechanic Certificate: Powerplant Rating` | 4 | 59 | ✓ |
| `FAA Pilot Certificate — Helicopter Rating` | → | `FAA Pilot Certificate: Helicopter Rating` | 1 | 1 | ✓ |
| `FEMA IS-200 Basic Incident Command System (ICS)` | → | `FEMA IS-200 Basic Incident Command System for Initial Response` | 2 | 1 | ✓ |
| `FEMA IS-700 — Introduction to National Incident Management System (NIMS)` | → | `FEMA IS-700 Introduction to National Incident Management System (NIMS)` | 1 | 0 | ✓ |
| `Field Studies & Seminar 1` | → | `Field Studies and Seminar 1` | 1 | 1 | ✓ |
| `Fire Company Officer 2D & 2E` | → | `Fire Company Officer 2D and 2E` | 1 | 1 | ✓ |
| `Fire Control 3A — Structural Fire Fighting in Acquired Structures` | → | `Fire Control 3A: Structural Fire Fighting in Acquired Structures` | 1 | 0 | ✓ |
| `Fire Control 3B — Structural Fire Fighting in Live-fire Simulators` | → | `Fire Control 3B: Structural Fire Fighting in Live-fire Simulators` | 1 | 1 | ✓ |
| `Fire Control 4A — Ignitable Liquids and Gases Awareness and Operations` | → | `Fire Control 4A: Ignitable Liquids and Gases Awareness and Operations` | 1 | 0 | ✓ |
| `Fire Inspector II` | → | `Fire Inspector 2` | 1 | 0 | ✓ |
| `Fire Inspector — California Specific` | → | `Fire Inspector: California Specific` | 1 | 1 | ✓ |
| `Fire Officer — Company Officer 2A–2E (Full Series)` | → | `Fire Officer: Company Officer 2A–2E (Full Series)` | 1 | 8 | ✓ |
| `Fire Science Career Devopment Promotions` | → | `Fire Science Career Development Promotions` | 3 | 3 | ✓ |
| `Fire Science Tactics & Strategy` | → | `Fire Science Tactics and Strategy` | 4 | 4 | ✓ |
| `Fire Service Conditioning & Physical Agility Development` | → | `Fire Service Conditioning and Physical Agility Development` | 1 | 0 | ✓ |
| `Fire Service In-Service Training — Administration` | → | `Fire Service In-Service Training: Administration` | 12 | 11 | ✓ |
| `Fire Service In-Service Training — Command & Control` | → | `Fire Service In-Service Training: Command and Control` | 11 | 11 | ✓ |
| `Fire Service In-Service Training — EMS` | → | `Fire Service In-Service Training: EMS` | 8 | 8 | ✓ |
| `Fire Service In-Service Training — Operations` | → | `Fire Service In-Service Training: Operations` | 8 | 8 | ✓ |
| `Fire Service In-Service Training — Special Operations` | → | `Fire Service In-Service Training: Special Operations` | 9 | 9 | ✓ |
| `Firefighter 1 Academy — Advanced` | → | `Firefighter 1 Academy: Advanced` | 1 | 1 | ✓ |
| `Firefighter 1 — Haz Mat + WMD` | → | `Firefighter 1: Haz Mat and WMD` | 1 | 0 | ✓ |
| `First Aid, CPR and AED` | → | `First Aid, CPR, and AED` | 4 | 0 | ✓ |
| `First Receiver Operations & Decontamination for Healthcare` | → | `First Receiver Operations and Decontamination for Healthcare` | 1 | 0 | ✓ |
| `Fundamentals of Public Speaking` | → | `Public Speaking` | 1 | 1 | ✓ |
| `Garde Manger — Intermediate Professional Culinary Cookery` | → | `Garde Manger: Intermediate Professional Culinary Cookery` | 1 | 1 | ✓ |
| `General Electrician Certification — Solar` | → | `General Electrician Certification: Solar` | 1 | 1 | ✓ |
| `Generic Credit by Exam — San Diego Miramar College` | → | `Generic Credit by Exam: San Diego Miramar College` | 1 | 0 | ✓ |
| `Generic Credit by Exam — San Jose City College` | → | `Generic Credit by Exam: San Jose City College` | 1 | 0 | ✓ |
| `Generic Military Service Credit — Madera College` | → | `Generic Military Service Credit: Madera College` | 1 | 1 | ✓ |
| `Generic Portfolio Review — San Bernardino Valley College (Water Supply Technology)` | → | `Generic Portfolio Review: San Bernardino Valley College (Water Supply Technology)` | 1 | 1 | ✓ |
| `Global Climate Change — Introduction to Weather and Climate` | → | `Global Climate Change: Introduction to Weather and Climate` | 1 | 1 | ✓ |
| `Graphic Communications 1 — Orthographic Drawings` | → | `Graphic Communications 1: Orthographic Drawings` | 1 | 0 | ✓ |
| `Growth and Development — Adult and Geriatric Psychology` | → | `Growth and Development: Adult and Geriatric Psychology` | 1 | 1 | ✓ |
| `HTML and CSS Beginning` | → | `HTML and CSS 1` | 1 | 1 | ✓ |
| `HTML and CSS Intermediate` | → | `HTML and CSS 2` | 1 | 1 | ✓ |
| `HVAC — Hydronics and Air Distribution` | → | `HVAC: Hydronics and Air Distribution` | 1 | 1 | ✓ |
| `HVAC — Sheet Metal` | → | `HVAC: Sheet Metal` | 1 | 1 | ✓ |
| `Hazardous Materials First Responder Operational — Decontamination` | → | `Hazardous Materials First Responder Operational: Decontamination` | 3 | 1 | ✓ |
| `Hazardous Waste Operations and Emergency Response (HAZWOPER) — Initial` | → | `Hazardous Waste Operations and Emergency Response (HAZWOPER): Initial` | 1 | 1 | ✓ |
| `Heating and Air Conditioning (ASE A7 standards)` | → | `Heating and Air Conditioning (ASE A7 Standards)` | 3 | 1 | ✓ |
| `High-Intermediate Academic Reading and Writing (ESL)` | → | `ESL Academic Reading and Writing Intermediate` | 1 | 0 | ✓ |
| `Horticultural & Landscape Photography` | → | `Horticultural and Landscape Photography` | 2 | 0 | ✓ |
| `IBEW Electrician Apprenticeship — Journeyperson` | → | `IBEW Electrician Apprenticeship: Journeyperson` | 5 | 0 | ✓ |
| `IBEW Electrician Apprenticeship — Year 1` | → | `IBEW Electrician Apprenticeship: Year 1` | 4 | 4 | ✓ |
| `IBEW Electrician Apprenticeship — Year 2` | → | `IBEW Electrician Apprenticeship: Year 2` | 4 | 4 | ✓ |
| `IBEW Electrician Apprenticeship — Year 3` | → | `IBEW Electrician Apprenticeship: Year 3` | 4 | 4 | ✓ |
| `IBEW Electrician Apprenticeship — Year 4` | → | `IBEW Electrician Apprenticeship: Year 4` | 4 | 4 | ✓ |
| `IBEW Electrician Apprenticeship — Year 5` | → | `IBEW Electrician Apprenticeship: Year 5` | 4 | 4 | ✓ |
| `IBEW Power Lineman Apprenticeship — Journeyperson` | → | `IBEW Power Lineman Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `IBEW Power Lineman Apprenticeship — Year 1` | → | `IBEW Power Lineman Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `IBEW Power Lineman Apprenticeship — Year 2` | → | `IBEW Power Lineman Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `IBEW Power Lineman Apprenticeship — Year 3` | → | `IBEW Power Lineman Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `IBEW Residential Wireman Apprenticeship — Journeyperson` | → | `IBEW Residential Wireman Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `IBEW Residential and Inside Wireman Apprenticeship — Journeyperson` | → | `IBEW Residential and Inside Wireman Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `ICS 100 — Introduction to the Incident Command System` | → | `ICS 100: Introduction to the Incident Command System` | 1 | 0 | ✓ |
| `ICS 300 — Intermediate Incident Command System` | → | `ICS 300: Intermediate Incident Command System` | 2 | 1 | ✓ |
| `ICS 400 — Advanced Incident Command System` | → | `ICS 400: Advanced Incident Command System` | 3 | 1 | ✓ |
| `ICS-200` | → | `ICS-200: Basic Incident Command System for Initial Response` | 1 | 1 | ✓ |
| `Information & Communication Technology Essentials` | → | `Information and Communication Technology Essentials` | 2 | 0 | ✓ |
| `Instructor I Instructional Methodology` | → | `Instructor 1 Instructional Methodology` | 1 | 0 | ✓ |
| `Instructor II Instructional Development` | → | `Instructor 2 Instructional Development` | 1 | 0 | ✓ |
| `Intensive Reading, Writing, and Reasoning` | → | `ESL Intensive Reading, Writing, and Reasoning` | 1 | 1 | ✓ |
| `Intermediate Wildland Fire Behavior` | → | `Intermediate Wildland Fire Behavior (S-290)` | 1 | 0 | ✓ |
| `International Master's Thesis — English` | → | `International Master's Thesis: English` | 1 | 1 | ✓ |
| `Interpersonal Communication (JST Military Credit)` | → | `Interpersonal Communication` | 1 | 1 | ✓ |
| `Intro to Addiction Studies: Addiction and the Community` | → | `Introduction to Addiction Studies: Addiction and the Community` | 1 | 0 | ✓ |
| `Intro to Automotive Mechanics` | → | `Introduction to Automotive Mechanics` | 1 | 0 | ✓ |
| `Intro to Process Technology` | → | `Introduction to Process Technology` | 1 | 0 | ✓ |
| `Intro to Renewable Energy` | → | `Introduction to Renewable Energy` | 1 | 0 | ✓ |
| `Introduction to Baking & Pastry` | → | `Introduction to Baking and Pastry` | 2 | 2 | ✓ |
| `Introduction to Creo and SolidWorks` | → | `Creo and SolidWorks Modeling 1` | 1 | 1 | ✓ |
| `Introduction to Human Communication (JST Military Credit)` | → | `Introduction to Human Communication` | 1 | 1 | ✓ |
| `Introduction to Web Development HTML5 & CSS` | → | `Introduction to Web Development HTML5 and CSS` | 1 | 0 | ✓ |
| `Iron Workers Apprenticeship — H01` | → | `Iron Workers Apprenticeship: H01` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H08/H97` | → | `Iron Workers Apprenticeship: H08/H97` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H15` | → | `Iron Workers Apprenticeship: H15` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H20` | → | `Iron Workers Apprenticeship: H20` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H25` | → | `Iron Workers Apprenticeship: H25` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H28` | → | `Iron Workers Apprenticeship: H28` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H30` | → | `Iron Workers Apprenticeship: H30` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H36` | → | `Iron Workers Apprenticeship: H36` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H40` | → | `Iron Workers Apprenticeship: H40` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — H65/H70` | → | `Iron Workers Apprenticeship: H65/H70` | 1 | 1 | ✓ |
| `Iron Workers Apprenticeship — Saturday Classes` | → | `Iron Workers Apprenticeship: Saturday Classes` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Cranes` | → | `Ironworker Apprenticeship: Cranes` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Detailing` | → | `Ironworker Apprenticeship: Detailing` | 2 | 1 | ✓ |
| `Ironworker Apprenticeship — General Rigging` | → | `Ironworker Apprenticeship: General Rigging` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Ironworker History` | → | `Ironworker Apprenticeship: Ironworker History` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Journeyperson` | → | `Ironworker Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Lead Hazard` | → | `Ironworker Apprenticeship: Lead Hazard` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Level 1` | → | `Ironworker Apprenticeship: Level 1` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Level 2` | → | `Ironworker Apprenticeship: Level 2` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Level 3` | → | `Ironworker Apprenticeship: Level 3` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Mixed Base` | → | `Ironworker Apprenticeship: Mixed Base` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — OSHA 30 and Extension Review` | → | `Ironworker Apprenticeship: OSHA 30 and Extension Review` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Post Tensioning 1` | → | `Ironworker Apprenticeship: Post Tensioning 1` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Post Tensioning 2` | → | `Ironworker Apprenticeship: Post Tensioning 2` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Reinforcing 2` | → | `Ironworker Apprenticeship: Reinforcing, Period 2` | 1 | 1 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 1` | → | `Ironworker Apprenticeship: Reinforcing, Period 1` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 3` | → | `Ironworker Apprenticeship: Reinforcing, Period 3` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 4` | → | `Ironworker Apprenticeship: Reinforcing, Period 4` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 5` | → | `Ironworker Apprenticeship: Reinforcing, Period 5` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 6` | → | `Ironworker Apprenticeship: Reinforcing, Period 6` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 7` | → | `Ironworker Apprenticeship: Reinforcing, Period 7` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Reinforcing, Period 8` | → | `Ironworker Apprenticeship: Reinforcing, Period 8` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 1` | → | `Ironworker Apprenticeship: Structural, Period 1` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 2` | → | `Ironworker Apprenticeship: Structural, Period 2` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 3` | → | `Ironworker Apprenticeship: Structural, Period 3` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 4` | → | `Ironworker Apprenticeship: Structural, Period 4` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 5` | → | `Ironworker Apprenticeship: Structural, Period 5` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 6` | → | `Ironworker Apprenticeship: Structural, Period 6` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 7` | → | `Ironworker Apprenticeship: Structural, Period 7` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Structural, Period 8` | → | `Ironworker Apprenticeship: Structural, Period 8` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Welding 1` | → | `Ironworker Apprenticeship: Welding 1` | 1 | 0 | ✓ |
| `Ironworker Apprenticeship — Welding 2` | → | `Ironworker Apprenticeship: Welding 2` | 1 | 1 | ✓ |
| `JST Military Training — Computer Applications` | → | `JST Military Training: Computer Applications` | 1 | 1 | ✓ |
| `JST Military Training — Introduction to Programming` | → | `JST Military Training: Introduction to Programming` | 1 | 1 | ✓ |
| `LA City Certified Welder — AWS D1.1 FCAW` | → | `LA City Certified Welder: AWS D1.1 FCAW` | 3 | 7 | ✓ |
| `LA City Certified Welder — AWS D1.1 FCAW-S` | → | `LA City Certified Welder: AWS D1.1 FCAW-S` | 1 | 4 | ✓ |
| `LA City Certified Welder — AWS D1.1 SMAW` | → | `LA City Certified Welder: AWS D1.1 SMAW` | 2 | 10 | ✓ |
| `LA City Certified Welder — AWS D1.8 FCAW-S` | → | `LA City Certified Welder: AWS D1.8 FCAW-S` | 1 | 4 | ✓ |
| `Lifting and Bracing Safety — Lifting Awareness` | → | `Lifting and Bracing Safety: Lifting Awareness` | 1 | 1 | ✓ |
| `Light Duty Hybrid/Electric Vehicle Specialist (ASE L3)` | → | `Light Duty Hybrid/Electric Vehicle Specialist (ASE L3 Standards)` | 1 | 0 | ✓ |
| `Light Gage Welding — AWS A` | → | `Light Gage Welding: AWS A` | 1 | 1 | ✓ |
| `Light Gage Welding — AWS B` | → | `Light Gage Welding: AWS B` | 1 | 1 | ✓ |
| `Light Gage Welding — LAC` | → | `Light Gage Welding: LAC` | 1 | 1 | ✓ |
| `Light Vehicle Diesel Engines (ASE A9)` | → | `Light Vehicle Diesel Engines (ASE A9 Standards)` | 1 | 0 | ✓ |
| `MSSC Certified Production Technician (CPT) — Machinist` | → | `MSSC Certified Production Technician (CPT): Machinist` | 1 | 12 | ✓ |
| `Manual Drive Train and Axles (ASE A3)` | → | `Manual Drive Train and Axles (ASE A3 Standards)` | 1 | 0 | ✓ |
| `Mechanical Systems Design & Evaluation 1` | → | `Mechanical Systems Design and Evaluation 1` | 1 | 1 | ✓ |
| `Mechanical Systems Design & Evaluation 2` | → | `Mechanical Systems Design and Evaluation 2` | 1 | 1 | ✓ |
| `Medical Surgical Nursing — Older Adult` | → | `Medical Surgical Nursing: Older Adult` | 1 | 0 | ✓ |
| `Microsoft Certified Solutions Associate (MCSA) — Windows Server` | → | `Microsoft Certified Solutions Associate (MCSA): Windows Server` | 1 | 1 | ✓ |
| `Microsoft Office Specialist — Access` | → | `Microsoft Office Specialist: Access` | 3 | 3 | ✓ |
| `Microsoft Office Specialist — Access Expert` | → | `Microsoft Office Specialist: Access Expert` | 3 | 1 | ✓ |
| `Microsoft Office Specialist — Associate` | → | `Microsoft Office Specialist: Associate` | 1 | 0 | ✓ |
| `Microsoft Office Specialist — Excel` | → | `Microsoft Office Specialist: Excel` | 10 | 5 | ✓ |
| `Microsoft Office Specialist — Excel Expert` | → | `Microsoft Office Specialist: Excel Expert` | 5 | 3 | ✓ |
| `Microsoft Office Specialist — Excel Expert and Access Expert (Office 2019)` | → | `Microsoft Office Specialist: Excel Expert and Access Expert` | 1 | 1 | ✓ |
| `Microsoft Office Specialist — Excel or Excel Expert` | → | `Microsoft Office Specialist: Excel or Excel Expert` | 1 | 0 | ✓ |
| `Microsoft Office Specialist — Expert` | → | `Microsoft Office Specialist: Expert` | 1 | 0 | ✓ |
| `Microsoft Office Specialist — Outlook` | → | `Microsoft Office Specialist: Outlook` | 6 | 3 | ✓ |
| `Microsoft Office Specialist — PowerPoint` | → | `Microsoft Office Specialist: PowerPoint` | 5 | 3 | ✓ |
| `Microsoft Office Specialist — Word` | → | `Microsoft Office Specialist: Word` | 11 | 6 | ✓ |
| `Microsoft Office Specialist — Word Expert` | → | `Microsoft Office Specialist: Word Expert` | 5 | 2 | ✓ |
| `Microsoft Office Specialist — Word or Word Expert` | → | `Microsoft Office Specialist: Word or Word Expert` | 1 | 0 | ✓ |
| `Military Tactical Wheeled Vehicle – Chassis (ASE MIL4)` | → | `Military Tactical Wheeled Vehicle: Chassis (ASE MIL4)` | 1 | 0 | ✓ |
| `Military Tactical Wheeled Vehicle – Drive Train (ASE MIL3)` | → | `Military Tactical Wheeled Vehicle: Drive Train (ASE MIL3)` | 1 | 0 | ✓ |
| `Military Tactical Wheeled Vehicle – Electrical/Electronic Systems (ASE MIL6)` | → | `Military Tactical Wheeled Vehicle: Electrical/Electronic Systems (ASE MIL6)` | 1 | 0 | ✓ |
| `Military Tactical Wheeled Vehicle – Heating, Ventilation and Air Conditioning (ASE MIL7)` | → | `Military Tactical Wheeled Vehicle: Heating, Ventilation and Air Conditioning (ASE MIL7)` | 1 | 0 | ✓ |
| `Museum & Gallery Techniques` | → | `Museum and Gallery Techniques` | 4 | 0 | ✓ |
| `NWCG S-190 — Introduction to Wildland Fire Behavior` | → | `Introduction to Wildland Fire Behavior (S-190)` | 1 | 0 | ✓ |
| `NWCG S-339 — Division/Group Supervisor (All-Risk)` | → | `NWCG S-339: Division/Group Supervisor (All-Risk)` | 1 | 0 | ✓ |
| `NWCG Wildland Fire Certifications (S-110 / IS-700 / IS-800 / P-101 / FI-110 / ICS-300 bundle)` | → | `NWCG Wildland Fire Certifications (S-110 IS-700/IS-800/P-101/FI-110/ICS-300 Bundle)` | 2 | 1 | ✓ |
| `NWCG Wildland Fire Certifications (S-130 / S-219 / S-230 / S-231 / S-270 bundle)` | → | `NWCG Wildland Fire Certifications (S-130/S-219/S-230/S-231/S-270 Bundle)` | 1 | 1 | ✓ |
| `NWCG Wildland Fire Certifications (S-130/S-230/S-231/S-270)` | → | `NWCG Wildland Fire Certifications (S-130/S-230/S-231/S-270 Bundle)` | 2 | 1 | ✓ |
| `NWCG Wildland Fire Certifications (S-190 / S-290 / ICS-100 / ICS-700 bundle)` | → | `NWCG Wildland Fire Certifications (S-190/S-290/ICS-100/ICS-700 Bundle)` | 1 | 2 | ✓ |
| `Networking Essentials (JST Military Credit)` | → | `Networking Essentials` | 1 | 1 | ✓ |
| `Nondestructive Testing Technician Apprenticeship — Journeyperson` | → | `Nondestructive Testing Technician Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `OSHA 035 — General Industry Outreach (30-hour)` | → | `OSHA 035: General Industry Outreach (30-hour)` | 1 | 1 | ✓ |
| `OSHA 10 — Outreach (10-hour)` | → | `OSHA 10: Outreach (10-hour)` | 1 | 1 | ✓ |
| `OSHA 30 — Construction Industry Outreach (30-hour)` | → | `OSHA 30: Construction Industry Outreach (30-hour)` | 2 | 1 | ✓ |
| `OSHA 30 — General Industry` | → | `OSHA 30: General Industry` | 2 | 3 | ✓ |
| `OSHA 30 — Outreach (30-hour)` | → | `OSHA 30: Outreach (30-hour)` | 1 | 1 | ✓ |
| `Open Water Rescuer — Basic` | → | `Open Water Rescuer: Basic` | 1 | 1 | ✓ |
| `PCAP — Certified Associate in Python Programming` | → | `PCAP: Certified Associate in Python Programming` | 2 | 1 | ✓ |
| `Payroll 101 — Foundations of Payroll Certificate` | → | `Payroll 101: Foundations of Payroll Certificate` | 1 | 1 | ✓ |
| `Plumbers and Pipefitters Welder Apprenticeship — Journeyperson` | → | `Plumbers and Pipefitters Welder Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `Plumbers and Pipefitters Welder Apprenticeship — Level 2` | → | `Plumbers and Pipefitters Welder Apprenticeship: Level 2` | 1 | 0 | ✓ |
| `Plumbers and Pipefitters Welder Apprenticeship — Level 3` | → | `Plumbers and Pipefitters Welder Apprenticeship: Level 3` | 1 | 0 | ✓ |
| `Plumbers and Pipefitters Welder Apprenticeship — Level 4` | → | `Plumbers and Pipefitters Welder Apprenticeship: Level 4` | 1 | 0 | ✓ |
| `Practical PC & Career Technologies` | → | `Practical PC and Career Technologies` | 2 | 0 | ✓ |
| `Principles & Practices of Teaching Young Children` | → | `Principles and Practices of Teaching Young Children` | 4 | 0 | ✓ |
| `Principles & Procedures of the Justice System (Administration of Justice 4)` | → | `Principles and Procedures of the Justice System (Administration of Justice 4)` | 1 | 1 | ✓ |
| `Print Reading — Digital Application Advanced` | → | `Print Reading: Digital Application Advanced` | 1 | 1 | ✓ |
| `Print Reading — Digital Planning Advanced` | → | `Print Reading: Digital Planning Advanced` | 1 | 1 | ✓ |
| `Print Reading — Specifications` | → | `Print Reading: Specifications` | 1 | 1 | ✓ |
| `Print Reading — Symbols` | → | `Print Reading: Symbols` | 1 | 1 | ✓ |
| `Remote Sensing & Digital Image Processing` | → | `Remote Sensing and Digital Image Processing` | 2 | 0 | ✓ |
| `Research Methods & Statistics in Criminal Justice` | → | `Research Methods and Statistics in Criminal Justice` | 1 | 0 | ✓ |
| `Retail Operations Specialist Apprenticeship — Journeyperson` | → | `Retail Operations Specialist Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `S-130 — Firefighter Training` | → | `S-130: Firefighter Training` | 1 | 0 | ✓ |
| `SMART Sheet Metal Apprenticeship — Year 1` | → | `SMART Sheet Metal Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `SMART Sheet Metal Apprenticeship — Year 2` | → | `SMART Sheet Metal Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `SMART Sheet Metal Apprenticeship — Year 3` | → | `SMART Sheet Metal Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `SMART Sheet Metal Apprenticeship — Year 4` | → | `SMART Sheet Metal Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `Sheet Metal Air Conditioning Mechanic Apprenticeship — Journeyperson` | → | `Sheet Metal Air Conditioning Mechanic Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `Sheet Metal Apprenticeship — Journeyperson` | → | `Sheet Metal Apprenticeship: Journeyperson` | 2 | 0 | ✓ |
| `Sheet Metal Apprenticeship — Year 1` | → | `Sheet Metal Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `Sheet Metal Apprenticeship — Year 2` | → | `Sheet Metal Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `Sheet Metal Apprenticeship — Year 3` | → | `Sheet Metal Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `Sheet Metal Apprenticeship — Year 4` | → | `Sheet Metal Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `Sheet Metal Service Technician Apprenticeship — Journeyperson` | → | `Sheet Metal Service Technician Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `Sheet Metal Service Technician Apprenticeship — Year 1` | → | `Sheet Metal Service Technician Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `Sheet Metal Service Technician Apprenticeship — Year 2` | → | `Sheet Metal Service Technician Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `Sheet Metal Service Technician Apprenticeship — Year 3` | → | `Sheet Metal Service Technician Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `Sheet Metal Service Technician Apprenticeship — Year 4` | → | `Sheet Metal Service Technician Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `Solid Modeling, Assemblies and Two Dimensional (2D) Drawings` | → | `SolidWorks Modeling, Assemblies, and 2D Drawings` | 1 | 0 | ✓ |
| `Solidworks Advanced Solid Modeling` | → | `SolidWorks Modeling 3` | 1 | 0 | ✓ |
| `Solidworks Intermediate Solid Modeling` | → | `SolidWorks Modeling 2` | 1 | 0 | ✓ |
| `Suspension and Steering (ASE A4 standards)` | → | `Suspension and Steering (ASE A4 Standards)` | 3 | 2 | ✓ |
| `Swiftwater & Flood Rescue Operations (NFPA 1670)` | → | `Swiftwater and Flood Rescue Operations (NFPA 1670)` | 2 | 1 | ✓ |
| `Tax Accounting — Business Entities` | → | `Tax Accounting: Business Entities` | 2 | 2 | ✓ |
| `Tax Accounting — Individuals` | → | `Tax Accounting: Individuals` | 2 | 2 | ✓ |
| `Tech of Smartphones & Mobile` | → | `Tech of Smartphones and Mobile` | 1 | 0 | ✓ |
| `Test, Adjust and Balance (TAB) Technician Apprenticeship — Journeyperson` | → | `Test, Adjust and Balance (TAB) Technician Apprenticeship: Journeyperson` | 2 | 0 | ✓ |
| `Theatre Design — Lighting` | → | `Theatre Design: Lighting` | 1 | 1 | ✓ |
| `Theatre Practicum — Technical Theatre in Production` | → | `Theatre Practicum: Technical Theatre in Production` | 1 | 1 | ✓ |
| `Tool and Equipment Applications — Emergency Response Procedures` | → | `Tool and Equipment Applications: Emergency Response Procedures` | 1 | 1 | ✓ |
| `Tool and Equipment Applications — Fall Protection` | → | `Tool and Equipment Applications: Fall Protection` | 1 | 1 | ✓ |
| `UA Air Conditioning and Refrigeration Apprenticeship — Year 1` | → | `UA Air Conditioning and Refrigeration Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Apprenticeship — Year 2` | → | `UA Air Conditioning and Refrigeration Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Apprenticeship — Year 3` | → | `UA Air Conditioning and Refrigeration Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Apprenticeship — Year 4` | → | `UA Air Conditioning and Refrigeration Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Apprenticeship — Year 5` | → | `UA Air Conditioning and Refrigeration Apprenticeship: Year 5` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Service Technician Apprenticeship — Journeyperson` | → | `UA Air Conditioning and Refrigeration Service Technician Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 1` | → | `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 2` | → | `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 3` | → | `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 4` | → | `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `UA Air Conditioning and Refrigeration Technology Apprenticeship — Year 5` | → | `UA Air Conditioning and Refrigeration Technology Apprenticeship: Year 5` | 1 | 0 | ✓ |
| `UA Local 342 Plumbers and Pipefitters Apprenticeship — SHME 150` | → | `UA Local 342 Plumbers and Pipefitters Apprenticeship: SHME 150` | 1 | 1 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Journeyperson` | → | `UA Plumbers and Pipefitters Apprenticeship: Journeyperson` | 3 | 0 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Level 1` | → | `UA Plumbers and Pipefitters Apprenticeship: Level 1` | 1 | 0 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Level 2` | → | `UA Plumbers and Pipefitters Apprenticeship: Level 2` | 2 | 0 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Level 3` | → | `UA Plumbers and Pipefitters Apprenticeship: Level 3` | 2 | 0 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Level 4` | → | `UA Plumbers and Pipefitters Apprenticeship: Level 4` | 1 | 0 | ✓ |
| `UA Plumbers and Pipefitters Apprenticeship — Year 1` | → | `UA Plumbers and Pipefitters Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `UA Plumbing Technology Apprenticeship — Journeyperson` | → | `UA Plumbing Technology Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `UA Plumbing Technology Apprenticeship — Year 1` | → | `UA Plumbing Technology Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `UA Plumbing Technology Apprenticeship — Year 2` | → | `UA Plumbing Technology Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `UA Plumbing Technology Apprenticeship — Year 3` | → | `UA Plumbing Technology Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `UA Plumbing Technology Apprenticeship — Year 4` | → | `UA Plumbing Technology Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `UA Refrigeration Service Technician Apprenticeship — Journeyperson` | → | `UA Refrigeration Service Technician Apprenticeship: Journeyperson` | 2 | 0 | ✓ |
| `UA Refrigeration Service Technician Apprenticeship — Level 1` | → | `UA Refrigeration Service Technician Apprenticeship: Level 1` | 1 | 0 | ✓ |
| `UA Refrigeration Service Technician Apprenticeship — Level 2` | → | `UA Refrigeration Service Technician Apprenticeship: Level 2` | 1 | 0 | ✓ |
| `UA Refrigeration Service Technician Apprenticeship — Level 3` | → | `UA Refrigeration Service Technician Apprenticeship: Level 3` | 1 | 0 | ✓ |
| `UA Refrigeration Service Technician Apprenticeship — Level 4` | → | `UA Refrigeration Service Technician Apprenticeship: Level 4` | 1 | 0 | ✓ |
| `UA Residential Plumbing Apprenticeship — Journeyperson` | → | `UA Residential Plumbing Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `UA Steamfitter Apprenticeship — Journeyperson` | → | `UA Steamfitter Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `UA Steamfitter Apprenticeship — Level 1` | → | `UA Steamfitter Apprenticeship: Level 1` | 1 | 0 | ✓ |
| `UA Steamfitter Apprenticeship — Level 2` | → | `UA Steamfitter Apprenticeship: Level 2` | 1 | 0 | ✓ |
| `UA Steamfitter Apprenticeship — Level 3` | → | `UA Steamfitter Apprenticeship: Level 3` | 1 | 0 | ✓ |
| `UA Steamfitter Apprenticeship — Level 4` | → | `UA Steamfitter Apprenticeship: Level 4` | 1 | 0 | ✓ |
| `UA Steamfitter and Pipefitter Apprenticeship — Year 4` | → | `UA Steamfitter and Pipefitter Apprenticeship: Year 4` | 1 | 0 | ✓ |
| `UA Steamfitting and Pipefitting Technology Apprenticeship — Journeyperson` | → | `UA Steamfitting and Pipefitting Technology Apprenticeship: Journeyperson` | 1 | 0 | ✓ |
| `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 1` | → | `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 1` | 1 | 0 | ✓ |
| `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 2` | → | `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 2` | 1 | 0 | ✓ |
| `UA Steamfitting and Pipefitting Technology Apprenticeship — Year 3` | → | `UA Steamfitting and Pipefitting Technology Apprenticeship: Year 3` | 1 | 0 | ✓ |
| `UA Welder Apprenticeship — Level 1` | → | `UA Welder Apprenticeship: Level 1` | 1 | 0 | ✓ |
| `Veterinary Assistance & Nursing: Emergency Procedures` | → | `Veterinary Assistance and Nursing: Emergency Procedures` | 1 | 1 | ✓ |
| `Virtual Lab School — Child Development` | → | `Virtual Lab School: Child Development` | 1 | 0 | ✓ |
| `Work-Based Learning — Computer Information Systems` | → | `Work-Based Learning: Computer Information Systems` | 1 | 1 | ✓ |
| `mergency Medical Technician-Paramedic-Didactic` | → | `Emergency Medical Technician-Paramedic-Didactic` | 1 | 0 | ✓ |

## Collisions (queued, non-blocking — curator decision required)

_None._

## Skipped

_None._

---

**See also:**

- `docs/exhibit_canonicalization_lessons.md` — Cred-Ref PR-5b scoping notes
- `docs/kb-notes/adr-supersede-dont-mutate-synthetic-layer.md` — why raw college-authored titles stay immutable when the synthetic layer renames
- `docs/coursecontrolnumber_remint.md` — the re-mint playbook this dry-run follows the discipline of
