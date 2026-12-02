-- S766 SkyQuoll, 2026-12-02: Sam's rulings on the two Kinesiology doubt cards the page did not list (Dec 2, 3:09 PM PT,
-- relayed by COBIx). Decided by Sam Lee, confidence 100. Discipline + the ruling's reason, as S749's receipt did.
-- INSERT only, ON CONFLICT DO NOTHING, cohort sam-rulings-s766@bot. Live read before writing: neither card held a
-- discipline or ccr_procedure_request row.
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('KINE M1656', 'discipline', 'Health', 'sam-rulings-s766@bot', '2026-12-02T23:09:00Z'),
  ('_CCR_PROCEDURE_REQUEST::2026-12-02T23:09:00Z-KINE_M1656', 'ccr_procedure_request', '{"mid": "KINE M1656", "title": "Healthful Living", "discipline_was": "Kinesiology", "ruling": "move", "to": "Health", "words": "Its courses sit under C-ID PH 100, Personal Health and Wellness.", "similar": false, "decided_by": "Sam Lee", "confidence": 100, "source": "Sam ruled, 2026-12-02 3:09 PM PT, relayed by COBIx; filed by S766"}', 'sam-rulings-s766@bot', '2026-12-02T23:09:00Z'),
  ('KINE M1806', 'discipline', 'Kinesiology', 'sam-rulings-s766@bot', '2026-12-02T23:09:00Z'),
  ('_CCR_PROCEDURE_REQUEST::2026-12-02T23:09:00Z-KINE_M1806', 'ccr_procedure_request', '{"mid": "KINE M1806", "title": "Stress Management", "discipline_was": "Kinesiology", "ruling": "keep", "to": null, "words": "Its courses sit under C-ID PH 107, Stress Management and Health.", "similar": false, "decided_by": "Sam Lee", "confidence": 100, "source": "Sam ruled, 2026-12-02 3:09 PM PT, relayed by COBIx; filed by S766"}', 'sam-rulings-s766@bot', '2026-12-02T23:09:00Z')
on conflict (course_id, field) do nothing;

-- Rollback (Rule 10 a2): delete from public.kb_curation where reviewer_email = 'sam-rulings-s766@bot';
-- Applied 2026-12-02 by S766 via execute_sql: RETURNING showed all 4 keys inserted (KINE M1656 discipline + ccr_procedure_request; KINE M1806 discipline + ccr_procedure_request).

-- Second write, same cohort: the landing rows for two of Sam's existing Keep rulings. KINE M1524 (Keep, 2026-11-09
-- 15:01:58Z) and KINE M1847 (Keep, 2026-11-10 15:48:43Z, words "keep kinesiology and also list as Psychology since
-- this appears to be a cross listed course") were saved before a Keep wrote its discipline row, so the fold
-- (kb/_apply_curation.py ruling_landed) never counted them and both stayed on kb/ccr_doubt.json while the Commons
-- called them ruled. reviewed_at carries each ruling's own time so the page dates it right. Live read before writing:
-- neither held a discipline or cross_listed_disciplines row.
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('KINE M1524', 'discipline', 'Kinesiology', 'sam-rulings-s766@bot', '2026-11-09T15:01:58Z'),
  ('KINE M1847', 'discipline', 'Kinesiology', 'sam-rulings-s766@bot', '2026-11-10T15:48:43Z'),
  ('KINE M1847', 'cross_listed_disciplines', 'Psychology', 'sam-rulings-s766@bot', '2026-11-10T15:48:43Z')
on conflict (course_id, field) do nothing;
-- Applied 2026-12-02 by S766 via execute_sql: RETURNING showed all 3 keys inserted.
-- The rollback line above covers all 7 rows (one cohort).
