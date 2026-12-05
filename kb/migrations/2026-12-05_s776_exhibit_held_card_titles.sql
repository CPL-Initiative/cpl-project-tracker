-- declared-rows: public.kb_curation 4 max
-- Exhibits production filing, note 1 of 3 (S776): the common exhibit title changes Sam approved 2026-12-04 5:03 PM PT.
-- Four Review cards (kb/exhibits_review.json) show a title_today of the file as their proposed common title, so their
-- exhibits read it as c. Each takes the row's final_title through the CER's own save, a `_UNCLASSIFIED::<raw>`
-- unified_title_assignment row, which the nightly CER sync and fold carry into kb/unified_titles.json. G0032 is COBIx's
-- step 3; the First Aid and Automotive cards are the newer exhibits Sam ruled take the final title too (5:17 PM PT);
-- the Health and Wellness card is counted under its title in his file. The cards and their exhibits:
-- kb/reference/exhibits_production_2026-12-04/held_card_assignments.json.
-- ORDER: trigger this file only after cred-rename-apply.yml (only_plan=exhibit-common-titles-2026-12-04) has landed on
-- main. Before it, the fold would mint 'Automotive Maintenance and Light Repair' and the plan's rename into it would hold.
-- No issuer row: the issuer stays the target credential's. Live read before this file (S776): no kb_curation row on
-- any of the four keys. INSERT only, ON CONFLICT (course_id, field) DO NOTHING, cohort reviewer_email exhibits-production-s776@bot;
-- a key a person saves first takes no insert and the receipt names it.
-- Privacy (Rule 10 a3): an exhibit title and a common title per row; no student or staff detail. The curators' existing write.
-- RECEIPT: kb/migrations/2026-12-05_s776_exhibit_held_card_titles_receipt.json
-- ROLLBACK: kb/migrations/2026-12-05_s776_exhibit_held_card_titles_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email) values
  ('_UNCLASSIFIED::Adult and Pediatric First Aid/CPR/AED Certificate', 'unified_title_assignment', 'First Aid, CPR, and AED', 'exhibits-production-s776@bot'),
  ('_UNCLASSIFIED::Hazardous Waste & Emergency Response', 'unified_title_assignment', 'Hazardous Waste Operations and Emergency Response (HAZWOPER)', 'exhibits-production-s776@bot'),
  ('_UNCLASSIFIED::Health & Wellness Military', 'unified_title_assignment', 'Personal Health and Wellness', 'exhibits-production-s776@bot'),
  ('_UNCLASSIFIED::Intermediate Auto MLR I & Advanced Auto MLR II (Formerly Auto MLR I & II) - Santa Ana High School', 'unified_title_assignment', 'Automotive Maintenance and Light Repair', 'exhibits-production-s776@bot')
on conflict (course_id, field) do nothing;
