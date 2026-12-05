-- declared-rows: public.kb_curation 4
-- Rollback of kb/migrations/2026-12-05_s776_exhibit_held_card_titles.sql (S776). Per docs/reference/data_write_rollback.md, read live first and set the count to the rows
-- this will delete. Deletes the cohort's assignment rows on the four keys only; a row a person saved under a key stays.
-- The nightly fold does not unfold a raw it already filed: after this, revert that run's kb/unified_titles.json entries
-- for the four raws (they hold no other value).
delete from public.kb_curation where reviewer_email = 'exhibits-production-s776@bot' and field = 'unified_title_assignment'
  and course_id in ('_UNCLASSIFIED::Adult and Pediatric First Aid/CPR/AED Certificate', '_UNCLASSIFIED::Hazardous Waste & Emergency Response', '_UNCLASSIFIED::Health & Wellness Military', '_UNCLASSIFIED::Intermediate Auto MLR I & Advanced Auto MLR II (Formerly Auto MLR I & II) - Santa Ana High School');
