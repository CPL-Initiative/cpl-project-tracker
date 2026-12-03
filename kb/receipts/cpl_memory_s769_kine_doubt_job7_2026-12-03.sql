-- cpl_memory, SkyKowari (S769), 2026-12-03: Sam's job-7 Kinesiology doubt rulings (Dec 3, 7:31 to 7:37 AM PT, card by
-- card in the Courses bot's chat, relayed in session S769). The data write is kb/receipts/sam_rulings_kine_doubt_job7_2026-12-03_s769.sql.
insert into public.cpl_memory (slug, kind, status, org, visibility, title, summary, detail, source, tags, event_date, author, verified_by, verified_at)
values ('r-kine-doubt-job7-sam-2026-12-03', 'decision', 'verified', 'cpl', 'internal',
  'Sam: job-7 Kinesiology doubt cards, 9 kept in Kinesiology, 5 first aid/CPR/AED cards moved to Health',
  'Sam, Dec 3 7:31-7:37 AM PT: Keep Kinesiology on KINE M1427, M1542, M1801, M1205, M1519, M1736, M1883, M1282, M1956; Move to Health on M1108, M1470, M1476, M9001, M9026 under his Nov 28 M1142 rule, now procedure first_aid_cpr_aed_to_health. College local subject codes stay. Saved as discipline rows, cohort sam-rulings-s769@bot.',
  'Every Keep saves the discipline itself (the #3447 lesson). The doubt list goes from 14 cards to 0 on main''s next rebuild. KINE M1553 (Sam''s Nov 28 Keep, saved live) now shows as settled: the generator settles any ruling in kb/ccr_procedures.json requests whose save landed. Open with Sam: whether College of the Desert KINE 303 and Orange Coast KIN A001N (full lifeguard training) move from M9026 to M1801; M9026 membership untouched.',
  'Sam, 2026-12-03 7:31-7:37 AM PT, Courses bot chat (common-subject-doubt-job7.md), relayed in session S769', array['commons','kinesiology','doubt','ccr','health'], date '2026-12-03', 'SkyKowari (S769)', 'Sam Lee', now())
on conflict (slug) do nothing
returning slug;
-- ROLLBACK: delete from public.cpl_memory where slug = 'r-kine-doubt-job7-sam-2026-12-03' and author = 'SkyKowari (S769)';
-- VERIFY: select slug, status, length(summary) from public.cpl_memory where slug = 'r-kine-doubt-job7-sam-2026-12-03';
