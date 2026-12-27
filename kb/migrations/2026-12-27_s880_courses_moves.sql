-- declared-rows: public.kb_curation 40
-- 40 courses move to the common subject first ruled for each: 39 new discipline rows and 1 changed.
-- Ruled December 26 and 27, 2026; each was then confirmed in its present subject with its whole group (December 27, 5:30 to
-- 5:38 AM PT). Asked which of the two is meant, the person answered "Move the 40 courses" (December 27, 9:11 AM PT).
-- Written by kb/_file_courses_moves_dec27.py from the receipts of the two files of rulings; rows md5 57cae288e6ab427011892a1cb10db7c0.
-- The 39: INSERT, ON CONFLICT DO NOTHING, only while the group confirm still names the subject it did. The 1: UPDATE, only while
-- the row is the one that was read. A row saved since leaves the count short, and the exact count rolls the whole file back.
-- The group confirms stay: a course's own discipline row outranks them. Cohort cc-subjects-s880b@bot.
-- A course ruled into another common subject keeps its number until the next re-mint (docs/coursecontrolnumber_remint.md).
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a course number and two subject names per row; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-27_s880_courses_moves_receipt.json
-- ROLLBACK: kb/migrations/2026-12-27_s880_courses_moves_rollback.sql

insert into public.kb_curation (course_id, field, value, reviewer_email)
select m.course_id, 'discipline', m.to_subject, 'cc-subjects-s880b@bot'
  from (values
  ('BUSI M1009', 'Accounting', 'Business'),
  ('BUSI M1012', 'Accounting', 'Business'),
  ('BUSI M1035', 'Accounting', 'Business'),
  ('BUSI M1054', 'Accounting', 'Business'),
  ('BUSI M1076', 'Accounting', 'Business'),
  ('BUSI M1090', 'Office Technologies', 'Business'),
  ('BUSI M1092', 'Political Science', 'Business'),
  ('BUSI M1093', 'Office Technologies', 'Business'),
  ('BUSI M1097', 'Office Technologies', 'Business'),
  ('BUSI M1137', 'Office Technologies', 'Business'),
  ('BUSI M1224', 'Office Technologies', 'Business'),
  ('BUSI M1269', 'Office Technologies', 'Business'),
  ('BUSI M1295', 'Office Technologies', 'Business'),
  ('BUSI M1335', 'Office Technologies', 'Business'),
  ('BUSI M1336', 'Office Technologies', 'Business'),
  ('BUSI M1341', 'Office Technologies', 'Business'),
  ('BUSI M1390', 'Office Technologies', 'Business'),
  ('BUSI M1423', 'Office Technologies', 'Business'),
  ('BUSI M1424', 'Office Technologies', 'Business'),
  ('BUSI M1439', 'Accounting', 'Business'),
  ('BUSI M1453', 'Accounting', 'Business'),
  ('BUSI M1455', 'Accounting', 'Business'),
  ('BUSI M9011', 'Accounting', 'Business'),
  ('BUSI M9017', 'Accounting', 'Business'),
  ('BUSI M9138', 'Furniture Making', 'Business'),
  ('BUSI M9165', 'Accounting', 'Business'),
  ('BUSI M9176', 'Office Technologies', 'Business'),
  ('CRIM M1063', 'Health', 'Administration of Justice'),
  ('CRIM M1330', 'Work Experience Instructors', 'Administration of Justice'),
  ('ENGL M1105', 'Film and Media Studies', 'English'),
  ('ENGL M1292', 'Film and Media Studies', 'English'),
  ('ENGL M1325', 'Film and Media Studies', 'English'),
  ('ENGL M1381', 'Film and Media Studies', 'English'),
  ('ENGL M1414', 'Communication Studies', 'English'),
  ('ENGL M9031', 'Library Science', 'English'),
  ('FTVE M1096', 'Commercial Music', 'Film and Media Studies'),
  ('FTVE M1103', 'Commercial Music', 'Film and Media Studies'),
  ('HIST M1195', 'Counseling', 'History'),
  ('HTEC M9003', 'Older Adults: Noncredit', 'Health Care Ancillaries')
  ) as m(course_id, to_subject, confirmed_as)
  join public.kb_curation k
    on k.course_id = m.course_id and k.field = 'discipline_bulk_confirm' and k.value = m.confirmed_as
on conflict do nothing;

update public.kb_curation
   set value = 'Accounting', reviewer_email = 'cc-subjects-s880b@bot', reviewed_at = now()
 where course_id = 'BUSI M1434' and field = 'discipline' and value = 'Business'
   and reviewed_at = '2026-12-27 13:37:57.179+00'::timestamptz;
