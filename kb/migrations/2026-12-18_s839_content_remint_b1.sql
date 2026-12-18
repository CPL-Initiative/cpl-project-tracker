-- declared-rows: public.kb_curation 102
-- The Batch-1 content remint (S839): the kb_curation writes of content-remint-b1.
-- COBIx, 2026-12-18, relayed by Sam in session S839: the Batch-1 discipline gate is cleared, the remint runs with the live disciplines, the seven splits by discipline and the Electricity/Electronics cross-list rule.
-- Applied after the merge (supabase-migrate.yml from kb/migrations/.apply), in the same cron window as
-- supabase-rekey.yml with kb/content_remint_out/2026-12-18/apply/alias_map.json. Plan: the same folder's plan.json.
-- Pointers: a card merged into a split card follows its own discipline (re-pointed), or becomes the home of
-- its discipline (its merge_into row deleted). Every pointer row is a bot's; each statement is guarded on its
-- value and reviewer, and raises when the row differs, so nothing is written from a stale read.
-- Cross-lists (r-electricity-electronics-cross-list-sam-2026-12-18): an INSERT under content-remint-s839@bot where a card has no row, or a guarded
-- UPDATE of a bot row that lacks one of Electricity, Electronics, Electronic Technology.
-- Privacy (Rule 10 a3): course ids, pointers and discipline names only.
-- ROLLBACK: kb/migrations/2026-12-18_s839_content_remint_b1_rollback.sql

begin;

do $$ begin update public.kb_curation set value = 'ARTS M1668' where course_id = 'GFCD M10HW' and field = 'merge_into' and value = 'ARCH M1137' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer GFCD M10HW'; end if; end $$;
do $$ begin delete from public.kb_curation where course_id = 'SONO M1003' and field = 'merge_into' and value = 'DENT M1004' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer SONO M1003'; end if; end $$;
do $$ begin update public.kb_curation set value = 'RADT M1087' where course_id = 'DENT M1001' and field = 'merge_into' and value = 'DENT M1042' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer DENT M1001'; end if; end $$;
do $$ begin update public.kb_curation set value = 'SONO M1042' where course_id = 'SONO M10AH' and field = 'merge_into' and value = 'DENT M1042' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer SONO M10AH'; end if; end $$;
do $$ begin update public.kb_curation set value = 'RADT M1088' where course_id = 'DENT M1002' and field = 'merge_into' and value = 'DENT M1043' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer DENT M1002'; end if; end $$;
do $$ begin update public.kb_curation set value = 'SONO M1043' where course_id = 'SONO M10AK' and field = 'merge_into' and value = 'DENT M1043' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer SONO M10AK'; end if; end $$;
do $$ begin update public.kb_curation set value = 'HTEC M1027' where course_id = 'HTEC M1003' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M1003'; end if; end $$;
do $$ begin update public.kb_curation set value = 'HTEC M1027' where course_id = 'HTEC M1016' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M1016'; end if; end $$;
do $$ begin delete from public.kb_curation where course_id = 'HTEC M1027' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M1027'; end if; end $$;
do $$ begin update public.kb_curation set value = 'HTEC M1027' where course_id = 'HTEC M10AZ' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M10AZ'; end if; end $$;
do $$ begin update public.kb_curation set value = 'HTEC M1027' where course_id = 'HTEC M10BA' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M10BA'; end if; end $$;
do $$ begin update public.kb_curation set value = 'HTEC M1027' where course_id = 'HTEC M10DG' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M10DG'; end if; end $$;
do $$ begin delete from public.kb_curation where course_id = 'PHMT M10AC' and field = 'merge_into' and value = 'DENT M1046' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer PHMT M10AC'; end if; end $$;
do $$ begin update public.kb_curation set value = 'DENT M1143' where course_id = 'DENT M10MD' and field = 'merge_into' and value = 'EMST M1045' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer DENT M10MD'; end if; end $$;
do $$ begin update public.kb_curation set value = 'DENT M1143' where course_id = 'DENT M10ME' and field = 'merge_into' and value = 'EMST M1045' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer DENT M10ME'; end if; end $$;
do $$ begin update public.kb_curation set value = 'DENT M1143' where course_id = 'DENT M10MH' and field = 'merge_into' and value = 'EMST M1045' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer DENT M10MH'; end if; end $$;
do $$ begin update public.kb_curation set value = 'DENT M1143' where course_id = 'DENT M10PS' and field = 'merge_into' and value = 'EMST M1045' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer DENT M10PS'; end if; end $$;
do $$ begin delete from public.kb_curation where course_id = 'HTEC M10HX' and field = 'merge_into' and value = 'EMST M1045' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer HTEC M10HX'; end if; end $$;
do $$ begin update public.kb_curation set value = 'RADT M1089' where course_id = 'DENT M1003' and field = 'merge_into' and value = 'PTAS M1011' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer DENT M1003'; end if; end $$;
do $$ begin update public.kb_curation set value = 'SONO M1019' where course_id = 'SONO M10AQ' and field = 'merge_into' and value = 'PTAS M1011' and reviewer_email = 'automerge-v1@bot'; if not found then raise exception 'stale pointer SONO M10AQ'; end if; end $$;
do $$ begin update public.kb_curation set value = 'CNST M1188' where course_id = 'CNST M10IF' and field = 'merge_into' and value = 'ELEC M1047' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer CNST M10IF'; end if; end $$;
do $$ begin delete from public.kb_curation where course_id = 'PLMB M10DQ' and field = 'merge_into' and value = 'ELEC M1056' and reviewer_email = 'automerge-titlelane-v1@bot'; if not found then raise exception 'stale pointer PLMB M10DQ'; end if; end $$;

insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1002', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1004', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1010', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1011', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1012', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1014', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1016', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1019', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1021', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1022', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1025', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1026', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1055', 'cross_listed_disciplines', 'Electricity', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1057', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELCT M1059', 'cross_listed_disciplines', 'Electricity', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1002', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1003', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1004', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1006', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1007', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1009', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1010', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1014', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1016', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1017', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1019', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1021', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1022', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1023', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1025', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1026', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1027', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1034', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1035', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1037', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1040', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1041', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1042', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1043', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1044', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1046', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1047', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1053', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1055', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M1088', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10FD', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10FF', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10FG', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10GD', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10GQ', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10GZ', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10HH', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M10QP', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELEC M9029', 'cross_listed_disciplines', 'Electronics', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M1026', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M1039', 'cross_listed_disciplines', 'Electricity', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M1042', 'cross_listed_disciplines', 'Electricity', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M1061', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10BU', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10DD', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10EV', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10EW', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10HS', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10IK', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M10IR', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9003', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9012', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9015', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9018', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9020', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9022', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M9027', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90AG', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90AH', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90AR', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90AT', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90BA', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90BC', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90BD', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;
insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at) values ('ELET M90BE', 'cross_listed_disciplines', 'Electronic Technology', 'content-remint-s839@bot', now()) on conflict do nothing;

commit;

-- Read back: expect 80 rows under the cohort and 0 pointers left on their old card:
--   select count(*) from public.kb_curation where reviewer_email = 'content-remint-s839@bot';
