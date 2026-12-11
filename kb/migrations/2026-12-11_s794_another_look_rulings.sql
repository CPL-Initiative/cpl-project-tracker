-- declared-rows: public.kb_curation 12
-- Sam's rulings on the six Another look exhibit cards (Dec 10, 7:17 AM PT) and his ESL Foundations rule (7:18 AM PT:
-- "i want all the esl foundations to be multiple skills"), relayed by COBIx on issue #4516, filed by S794.
-- 12 kb_curation rows, every one a person's save (reviewer_email slee@cccco.edu), so the fold's revise lane and the
-- sweep read them as his:
--   card 4cdac1de6ee4  Woodland ESOL 570: "...Nonnative Speakers III" to "...Nonnative Speakers 3"   3 rows (2 UPDATE, 1 INSERT)
--   card 253b65d70237  Lemoore ASF 003: "Agricultural Safety" to "Agriculture Safety"              3 rows (2 UPDATE, 1 INSERT)
--   cards 1a582025f38c, 26789e32ae92, 3d5910e9a031, 08f94bf9a067: keeps, one title_sweep_kept each   4 rows (4 INSERT)
--   ESL foundations: ESLN 309A and "Completion of ESLN 310C" to "ESL Multiple Skills 1"           2 rows (2 UPDATE)
-- Declared: 12 rows touched, 6 INSERT and 6 UPDATE. The runner rolls the whole file back on any other count, and its
-- BEFORE UPDATE trigger copies the 6 old rows into public.kb_curation_backup_m<version> before they change (the apply
-- receipt names the table). The upsert on (course_id, field) moves value, reviewer_email and reviewed_at; the two
-- issuing_agency_assignment rows keep their value and take Sam's reviewer and time.
-- ORDER (ask 3): the live "Agriculture Safety" record in kb/credentials.json lands with this PR, on main, before this
-- file applies; then the nightly fold moves ASF 003. NC 193 stays under "Agricultural Safety"; the Dec 5 fold stands.
-- GUARD: the conductor's live pre-read (S794, 2026-12-11 ~14:45Z) is the plan. The DO block below refuses the file
-- when any of the 6 UPDATE keys no longer holds its pre-read value, reviewer and reviewed_at, or any of the 6 INSERT
-- keys now holds a row: a save made since wins, and the file is re-read and re-planned.
-- Privacy (Rule 10 a3): an exhibit title, a common title or an issuer per row; no student or staff detail. The
-- curators' existing write.
-- RECEIPT: kb/migrations/2026-12-11_s794_another_look_rulings_receipt.json
-- ROLLBACK: kb/migrations/2026-12-11_s794_another_look_rulings_rollback.sql

do $$
declare v_bad text;
begin
  with expected (course_id, field, value, reviewer_email, reviewed_at) as (values
      ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_assignment', 'Accelerated Academic English for Nonnative Speakers III', 'cer-procedure-course-identity@bot', '2026-12-08 19:51:55.387707+00'),
      ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'issuing_agency_assignment', 'California Community Colleges', 'cer-procedure-course-identity@bot', '2026-12-08 19:51:55.387707+00'),
      ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_assignment', 'Agriculture Safety', 'cer-procedure-course-identity@bot', '2026-10-18 17:37:29.85451+00'),
      ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'issuing_agency_assignment', 'California Community Colleges', 'cer-procedure-course-identity@bot', '2026-10-18 17:37:29.85451+00'),
      ('_UNCLASSIFIED::ESLN 309A', 'unified_title_assignment', 'ESL - Foundations', 'cer-procedure-course-identity@bot', '2026-11-21 15:42:56.294188+00'),
      ('_UNCLASSIFIED::Completion of ESLN 310C', 'unified_title_assignment', 'ESL - Foundations', 'slee@cccco.edu', '2026-11-22 15:18:06.616606+00')
  ), fresh (course_id, field) as (values
      ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_supersedes'),
      ('_UNCLASSIFIED::AI-1 and AI-3 Portfolio Review KG 11/23/26', 'title_sweep_kept'),
      ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_supersedes'),
      ('_UNCLASSIFIED::Creating Accessible Documents', 'title_sweep_kept'),
      ('_UNCLASSIFIED::Creating Accessible Media', 'title_sweep_kept'),
      ('_UNCLASSIFIED::ESLN 309A', 'title_sweep_kept')
  )
  select string_agg(why, '; ') into v_bad from (
    select e.course_id || ' / ' || e.field || ' changed since the pre-read' as why
      from expected e
      left join public.kb_curation k on k.course_id = e.course_id and k.field = e.field
     where k.course_id is null or k.value is distinct from e.value
        or k.reviewer_email is distinct from e.reviewer_email
        or k.reviewed_at::timestamptz is distinct from e.reviewed_at::timestamptz
    union all
    select f.course_id || ' / ' || f.field || ' holds a row now'
      from fresh f join public.kb_curation k on k.course_id = f.course_id and k.field = f.field
  ) x;
  if v_bad is not null then
    raise exception 'S794 another look rulings refused by the guard: %', v_bad;
  end if;
end $$;

insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values
  ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_assignment', 'Accelerated Academic English for Nonnative Speakers 3', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'issuing_agency_assignment', 'California Community Colleges', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ESOL 570 Accelerated Academic English for Nonnative Speakers III (Non-credit version for ESOL 70)', 'unified_title_supersedes', 'Accelerated Academic English for Nonnative Speakers III', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::AI-1 and AI-3 Portfolio Review KG 11/23/26', 'title_sweep_kept', 'Artificial Intelligence', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_assignment', 'Agriculture Safety', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'issuing_agency_assignment', 'California Community Colleges', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ASF 003: Agriculture Safety', 'unified_title_supersedes', 'Agricultural Safety', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::Creating Accessible Documents', 'title_sweep_kept', 'Creating Accessible Documents', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::Creating Accessible Media', 'title_sweep_kept', 'Creating Accessible Media', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ESLN 309A', 'title_sweep_kept', 'ESL - Foundations', 'slee@cccco.edu', '2026-12-10T15:17:00Z'),
  ('_UNCLASSIFIED::ESLN 309A', 'unified_title_assignment', 'ESL Multiple Skills 1', 'slee@cccco.edu', '2026-12-10T15:18:00Z'),
  ('_UNCLASSIFIED::Completion of ESLN 310C', 'unified_title_assignment', 'ESL Multiple Skills 1', 'slee@cccco.edu', '2026-12-10T15:18:00Z')
on conflict (course_id, field) do update
  set value = excluded.value, reviewer_email = excluded.reviewer_email, reviewed_at = excluded.reviewed_at;

-- Read back (expect 12 rows, each reviewer slee@cccco.edu, reviewed_at 2026-12-10T15:17:00Z or 15:18:00Z):
--   select json_agg(json_build_object('course_id', course_id, 'field', field, 'value', value, 'reviewer_email',
--     reviewer_email, 'reviewed_at', reviewed_at) order by course_id, field) from public.kb_curation
--   where reviewer_email = 'slee@cccco.edu' and reviewed_at::timestamptz in ('2026-12-10T15:17:00Z', '2026-12-10T15:18:00Z');
