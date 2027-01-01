-- declared-rows: public.course_outcomes 21
-- Los Angeles colleges: a form's own words leave 13 lists, and two courses get the outline that is theirs (S881).
-- 1. 19 lines leave 13 objective lists. Each is a lead-in ("Upon successful completion of the course, the student will be able:"), or the form's
--    own instruction to the writer ("use action verbs from Bloom's Taxonomy"). None is an objective. A list with no lead takes its first
--    one as its lead. Every objective stays, word for word.
-- 2. Valley's BRDCSTG 003 takes the outline approved on December 18, 2026, both lists.
-- 3. West's ART 101 is Survey of Art History I. Its two lists come from the outline of the second half, which prints ARTH C1200 (Survey
--    of Art from the Renaissance to Contemporary). They move there, and the statewide list beside them leaves. ART 101 takes copies
--    of the two lists of ARTH C1100, the outline that prints ART 101's control number. The receipt holds the proof.
-- 4. West's ADM JUS 014 loses its SLO row: one line, a lead-in printed twice and no outcome.
-- "Fix a wrong rule at its source" (CLAUDE.md): kb/_course_outcomes_headings.py drops such a line from now on, and
-- kb/course_outcomes/laccd/code_rekey_plan_s881.json files that outline under ARTH C1200 at each later load.
-- Written from the live rows of 2027-01-01T08:54:54.818262+00:00; plan md5 7f837a68c7567eadaf325263b6cd9de1.
-- The guard: each row is found by id and must still hold the list as it was read, each new list must hash to its planned fingerprint, and the three
-- courses must hold the rows they held and no other. All 21 rows or nothing.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: kb/migrations/2027-01-01_s881_los_angeles_outline_lists_receipt.json
-- ROLLBACK: kb/migrations/2027-01-01_s881_los_angeles_outline_lists_rollback.sql

with shorter(id, college, course_code, kind, places, lead, from_fp, to_fp) as (values
  (57594, 'Los Angeles Pierce College', 'JOURNAL 248', 'objective', array[0]::int[], 'Upon successful completion of this advanced course, the student will have had ''hands-on'' experience in the following:', '0213da3da7810f7feba27f4104a6f4fe', 'bbef4462ecc21e7caaa8afd5e91f1f2c'),
  (57773, 'Los Angeles Southwest College', 'ENGLISH 234', 'objective', array[37, 38]::int[], 'As a result of this learning experience, the student can:', '23ed14e97e31d096c2e07399fd2decb9', '5fdd2a86897f3c120fc35c49dccf08b0'),
  (60689, 'West Los Angeles College', 'POL SCI 007', 'objective', array[1]::int[], 'Upon successful completion of this course, the student will be able to', '491550ed76f5ec623953900fef6c12b0', '4a2ff43a93287579cf1fa0855bd0ce0e'),
  (61370, 'Los Angeles Harbor College', 'CH DEV 022', 'objective', array[0]::int[], 'Upon successful completion of this course, the student will be able to', '74ca1b11a38ff16f620fdf2082e673c0', 'b193b536eada4c0eed79c8186b0a2584'),
  (62046, 'Los Angeles Southwest College', 'FRENCH 001', 'objective', array[0]::int[], 'Upon successful completion of the course, the student will be able:', 'ab8ac436039ae2f0a3c4386c8ab7e612', '9057d286b7f60f74dc62ded7a57d38f8'),
  (64185, 'Los Angeles Southwest College', 'FRENCH 002', 'objective', array[0]::int[], 'Upon successful completion of the course, the student wil be able:', '0c99a9081d424714b9041472361e1285', 'fdfa86f1b3c6736c724ff7e060d110c3'),
  (64782, 'Los Angeles Valley College', 'VOC ED 152CE', 'objective', array[6]::int[], 'Upon successful completion of this course, the student will be able to', '6350b7e3fd58bb95caec8fef9a0b4352', '9d865374a04f92541de0cc40848d3d32'),
  (66131, 'Los Angeles Pierce College', 'JOURNAL 258', 'objective', array[0]::int[], 'Upon successful completion of this advanced course, the student will have had ''hands-on'' experience in the following:', '1af8ad6ca995773efa7969d4184ad74e', 'e5316387acdaf008561decaa309f4d9a'),
  (66341, 'Los Angeles Southwest College', 'MATH 235', 'objective', array[0, 1, 33, 34]::int[], 'Upon completion of this course, the student will be able to:', '293512bff43e944b1e50a2b5f8936d43', '817da2305a06afb107923e5d375d4c1c'),
  (68469, 'Los Angeles Southwest College', 'MATH 236', 'objective', array[0, 1]::int[], 'Upon successful completion of this course, the student will be able to :', 'a6e63acc9e78821d06e142585ccd0a97', '2b6c90936a56cec1c4c08db7dda7d940'),
  (70387, 'Los Angeles Pierce College', 'JOURNAL 268', 'objective', array[0]::int[], 'Upon successful completion of this advanced course, the student will have had ''hands-on'' experience in the following:', 'f6e8df8fe1f880be611888b613a70a03', '1b26d08de273145ae46835226d985a71'),
  (72521, 'Los Angeles Pierce College', 'JOURNAL 238', 'objective', array[0, 4]::int[], 'Upon successful completion of this advanced course, the student will have had ''hands-on'' experience in the following:', '19e871dfd0a6286889545a4a7bf41065', '9d43c73054d654641a0ff2ba59fbafb8'),
  (74223, 'Los Angeles Harbor College', 'JOURNAL 258', 'objective', array[0]::int[], 'Upon successful completion of this advanced course, the student will have had ''hands-on'' experience in the following:', '1af8ad6ca995773efa7969d4184ad74e', 'e5316387acdaf008561decaa309f4d9a')
), cut as (
  select o.id, p.lead, p.to_fp, k.outcomes
  from shorter p join public.course_outcomes o on o.id = p.id and o.college = p.college and o.course_code = p.course_code and o.kind = p.kind
  cross join lateral (select jsonb_agg(e.line order by e.n) as outcomes from jsonb_array_elements(o.outcomes)
                      with ordinality e(line, n) where (e.n - 1)::int <> all (p.places)) k
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp and md5(k.outcomes::text) = p.to_fp and o.lead is null and o.maps_to is null
), given(id, college, course_code, kind, from_fp, fresh, new) as (values   -- new: the columns that change; fresh: another outline, so it loads today
  (70962, 'Los Angeles Valley College', 'BRDCSTG 003', 'objective', '5f511d9cc1ad19914a2cafb06d1e5fe9', true, '{"course_title": "Voice and Diction", "outcomes": ["Demonstrate proper vocal techniques for radio, television, cable, Internet, and voice-over announcing.", "Demonstrate proper voice and diction for radio, television, cable, Internet, and voice-over announcing.", "Demonstrate effective ad-libbing skills for radio, television, cable, Internet, and voice-over announcing.", "Demonstrate effective breathing techniques on an open microphone.", "Demonstrate pitch control, rate control for effective voice and diction for radio, television, cable, Internet, and voice-over announcing.", "Read commercial, public service announcement, newscast, sportscast, and interview copy effectively for radio, television, cable, Internet, and voice-over announcing.", "Produce effective commercial, public service announcement, newscast, sportscast, and interview for radio, television, cable, Internet, and voice-over announcing."], "fingerprint": "85159ef7cedd7c903af567ffa5e2a68c", "source_url": "https://portalapi-laccd.elumenapp.com/public/courses/45799", "read_run": 53097304408}'::jsonb),
  (70963, 'Los Angeles Valley College', 'BRDCSTG 003', 'slo', 'dcb74da3f34688ec6d35f424e532a5a3', true, '{"course_title": "Voice and Diction", "outcomes": ["Students will be able to write basic examples of radio and television copy including a Public Service Announcement, commercials, news spots and editorials, and then voice them."], "fingerprint": "3d4cbe85e34a8aa3a714f0635d0903c7", "source_url": "https://portalapi-laccd.elumenapp.com/public/courses/45799", "read_run": 53097304408}'::jsonb),
  (69073, 'West Los Angeles College', 'ART 101', 'objective', '225895a08e8adc7d8d9c2fb0e8d709b6', false, '{"course_code": "ARTH C1200", "confidence": 90}'::jsonb),
  (69074, 'West Los Angeles College', 'ART 101', 'slo', 'b7640b4dd74777211e6c9c5dfd616555', false, '{"course_code": "ARTH C1200", "confidence": 90}'::jsonb)
), full_new as (
  select g.fresh, o.loaded_at as was_loaded, n.*
  from given g join public.course_outcomes o on o.id = g.id and o.college = g.college and o.course_code = g.course_code and o.kind = g.kind
  cross join lateral jsonb_populate_record(o, g.new) n
  where o.fingerprint = g.from_fp and md5(o.outcomes::text) = g.from_fp and md5(n.outcomes::text) = n.fingerprint and o.maps_to is null
), gone(id, college, course_code, kind, from_fp) as (values
  (73331, 'West Los Angeles College', 'ADM JUS 014', 'slo', 'f9c718a9b9dd762d308fee1bbe01e077'),   -- empty: its one line is the lead-in alone, printed twice
  (216180, 'West Los Angeles College', 'ARTH C1200', 'objective', '594c451e66897978e7689d7a0df89378')   -- the statewide list, now that the college's own stands under ARTH C1200
), leaves as (
  select o.id from gone p join public.course_outcomes o on o.id = p.id and o.college = p.college and o.course_code = p.course_code and o.kind = p.kind
  where o.fingerprint = p.from_fp and md5(o.outcomes::text) = p.from_fp
), copied as (   -- ARTH C1100's two lists, as they stand
  select o.* from (values (75477, '1f9261282a4baad70304d07e1899404f'), (75478, 'f7b8441625686cc4817b27043a47cc02')) p(id, fp) join public.course_outcomes o on o.id = p.id
  where o.fingerprint = p.fp and md5(o.outcomes::text) = p.fp and o.college = 'West Los Angeles College' and o.course_code = 'ARTH C1100'
), guard as (
  select (select count(*) from cut) as n_cut, (select count(*) from full_new) as n_given, (select count(*) from leaves) as n_gone, (select count(*) from copied) as n_copied,
         (select count(*) from public.course_outcomes o where (o.college = 'West Los Angeles College' and regexp_replace(upper(o.course_code), '[^A-Z0-9]', '', 'g') in ('ART101', 'ARTHC1200'))
             or (o.college = 'Los Angeles Valley College' and regexp_replace(upper(o.course_code), '[^A-Z0-9]', '', 'g') in ('BRDCSTG003', 'BRDCSTG3'))) as there
), ok as (
  select (g.n_cut = 13 and g.n_given = 4 and g.n_gone = 2 and g.n_copied = 2 and g.there = 5) as yes from guard g
), a as (
  update public.course_outcomes o set outcomes = t.outcomes, fingerprint = t.to_fp, lead = t.lead
    from cut t, ok where ok.yes and o.id = t.id
  returning o.id
), b as (
  update public.course_outcomes o set (course_code, course_title, heading, lead, outcomes, shape, fingerprint, source_url, read_run, confidence, flags, loaded_at)
       = (t.course_code, t.course_title, t.heading, t.lead, t.outcomes, t.shape, t.fingerprint, t.source_url, t.read_run, t.confidence, t.flags, case when t.fresh then now() else t.was_loaded end)
    from full_new t, ok where ok.yes and o.id = t.id
  returning o.id
), c as (
  delete from public.course_outcomes o using leaves x, ok where ok.yes and o.id = x.id
  returning o.id
), e as (
  insert into public.course_outcomes (college, course_code, course_title, heading, lead, outcomes, maps_to, shape, fingerprint, source_url, source_kind, source_system,
                                      read_run, kind, confidence, flags)
  select o.college, 'ART 101', o.course_title, o.heading, o.lead, o.outcomes, o.maps_to, o.shape, o.fingerprint, o.source_url, o.source_kind, o.source_system,
         o.read_run, o.kind, 90, array['renamed_outline', 'renamed_by_control_number', 'outline_of:ARTH C1100']
    from copied o, ok where ok.yes
  returning id
)
select case when ok.yes then jsonb_build_object('updated', (select count(*) from a) + (select count(*) from b), 'deleted', (select count(*) from c), 'inserted', (select count(*) from e))
            else ('refused by the guard: ' || g.n_cut || ' of 13 lists, ' || g.n_given || ' of 4 rows with another outline or code, ' || g.n_gone || ' of 2 rows that leave and '
                  || g.n_copied || ' of 2 rows to copy stand as they were read; the three courses hold ' || g.there || ' rows, and they held 5')::int::text::jsonb end as result
from guard g, ok;
