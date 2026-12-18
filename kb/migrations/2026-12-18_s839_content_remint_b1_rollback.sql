-- The rollback of kb/migrations/2026-12-18_s839_content_remint_b1.sql: every pointer back to its card, every cross-list
-- row back to its before-value, every inserted row removed by its cohort.

update public.kb_curation set value = 'ARCH M1137' where course_id = 'GFCD M10HW' and field = 'merge_into' and value = 'ARTS M1668';
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('SONO M1003', 'merge_into', 'DENT M1004', 'automerge-v1@bot', '2026-06-12T22:47:01.69179+00:00'::timestamptz) on conflict do nothing;
update public.kb_curation set value = 'DENT M1042' where course_id = 'DENT M1001' and field = 'merge_into' and value = 'RADT M1087';
update public.kb_curation set value = 'DENT M1042' where course_id = 'SONO M10AH' and field = 'merge_into' and value = 'SONO M1042';
update public.kb_curation set value = 'DENT M1043' where course_id = 'DENT M1002' and field = 'merge_into' and value = 'RADT M1088';
update public.kb_curation set value = 'DENT M1043' where course_id = 'SONO M10AK' and field = 'merge_into' and value = 'SONO M1043';
update public.kb_curation set value = 'DENT M1046' where course_id = 'HTEC M1003' and field = 'merge_into' and value = 'HTEC M1027';
update public.kb_curation set value = 'DENT M1046' where course_id = 'HTEC M1016' and field = 'merge_into' and value = 'HTEC M1027';
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('HTEC M1027', 'merge_into', 'DENT M1046', 'automerge-titlelane-v1@bot', '2026-06-13T17:47:56.243497+00:00'::timestamptz) on conflict do nothing;
update public.kb_curation set value = 'DENT M1046' where course_id = 'HTEC M10AZ' and field = 'merge_into' and value = 'HTEC M1027';
update public.kb_curation set value = 'DENT M1046' where course_id = 'HTEC M10BA' and field = 'merge_into' and value = 'HTEC M1027';
update public.kb_curation set value = 'DENT M1046' where course_id = 'HTEC M10DG' and field = 'merge_into' and value = 'HTEC M1027';
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('PHMT M10AC', 'merge_into', 'DENT M1046', 'automerge-titlelane-v1@bot', '2026-06-13T17:47:56.243497+00:00'::timestamptz) on conflict do nothing;
update public.kb_curation set value = 'EMST M1045' where course_id = 'DENT M10MD' and field = 'merge_into' and value = 'DENT M1143';
update public.kb_curation set value = 'EMST M1045' where course_id = 'DENT M10ME' and field = 'merge_into' and value = 'DENT M1143';
update public.kb_curation set value = 'EMST M1045' where course_id = 'DENT M10MH' and field = 'merge_into' and value = 'DENT M1143';
update public.kb_curation set value = 'EMST M1045' where course_id = 'DENT M10PS' and field = 'merge_into' and value = 'DENT M1143';
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('HTEC M10HX', 'merge_into', 'EMST M1045', 'automerge-titlelane-v1@bot', '2026-06-13T17:47:56.243497+00:00'::timestamptz) on conflict do nothing;
update public.kb_curation set value = 'PTAS M1011' where course_id = 'DENT M1003' and field = 'merge_into' and value = 'RADT M1089';
update public.kb_curation set value = 'PTAS M1011' where course_id = 'SONO M10AQ' and field = 'merge_into' and value = 'SONO M1019';
update public.kb_curation set value = 'ELEC M1047' where course_id = 'CNST M10IF' and field = 'merge_into' and value = 'CNST M1188';
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('PLMB M10DQ', 'merge_into', 'ELEC M1056', 'automerge-titlelane-v1@bot', '2026-06-13T17:47:56.243497+00:00'::timestamptz) on conflict do nothing;
delete from public.kb_curation where reviewer_email = 'content-remint-s839@bot' and field = 'cross_listed_disciplines';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10BQ' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10BV' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10BW' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10DQ' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10GX' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10GZ' and field = 'merge_into' and value = 'CNST M1189';
update public.kb_curation set value = 'CNST M1107' where course_id = 'CNST M10HA' and field = 'merge_into' and value = 'CNST M1189';
