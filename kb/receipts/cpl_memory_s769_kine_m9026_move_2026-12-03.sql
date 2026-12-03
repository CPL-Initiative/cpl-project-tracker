-- cpl_memory, SkyKowari (S769), 2026-12-03: Sam's 7:43 AM PT M9026 lifeguard move. Data write: the second block of
-- kb/receipts/sam_rulings_kine_doubt_job7_2026-12-03_s769.sql.
insert into public.cpl_memory (slug, kind, status, org, visibility, title, summary, detail, source, tags, event_date, author, verified_by, verified_at)
values ('r-kine-m9026-lifeguard-move-sam-2026-12-03', 'decision', 'verified', 'cpl', 'internal',
  'Sam: two full lifeguard-training courses move off KINE M9026 onto KINE M1801 Lifeguarding',
  'Sam, Dec 3 7:43 AM PT: College of the Desert KINE 303 (CCC000580069) and Orange Coast KIN A001N (CCC000580917) move off KINE M9026 onto KINE M1801 Lifeguarding, kept in Kinesiology. M9026 keeps OCC KIN A002N and KIN A003N and moves to Health. Membership move, not a re-mint; local codes stay.',
  'Saved as merge_into KINE M1801 on CN:CCC000580069 and CN:CCC000580917, cohort sam-rulings-s769@bot. Settles the question r-kine-doubt-job7-sam-2026-12-03 left open.',
  'Sam, 2026-12-03 7:43 AM PT, relayed in session S769', array['commons','kinesiology','doubt','ccr','membership'], date '2026-12-03', 'SkyKowari (S769)', 'Sam Lee', now())
on conflict (slug) do nothing
returning slug;
-- ROLLBACK: delete from public.cpl_memory where slug = 'r-kine-m9026-lifeguard-move-sam-2026-12-03' and author = 'SkyKowari (S769)';
