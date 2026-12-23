-- declared-rows: public.course_outcomes 68
-- Chabot College course outlines (S866n, 2026-12-23): give the stored course code of 68 live rows (34 courses, an
-- SLO row and an objective row each) the subject the outline index cut. The college numbers its athletics, dance and
-- physical education activity courses with letters first (ATHL BB13, DANC BAL1, PEAC AQA1); the index read the
-- letters as the subject, so read 44472580748 (Nov 19) filed and loaded PEAC AQA1 as AQA 1. The rows join no course,
-- and the 34 courses are counted as lacking outlines (hunt-courses-chabot-lettered-numbers-live-under-cut-code-s866n).
-- Nothing is inserted or deleted and no outcome text changes: course_code only. The plan, course by course:
-- kb/course_outcomes/chabot/code_rekey_plan_s866n.json (the loader reads it, so a later load posts the full code).
-- The guard (live SELECT 2026-12-23, 12:15Z): exactly 68 rows hold the listed ids, each a row of this college under
-- the listed cut code, kind and fingerprint, of read 44472580748; no other row of the college carries one of the 34
-- cut codes; and no row of the college already carries a planned full code. A failed guard raises, so nothing is
-- written. The runner backs each row up first (course_outcomes_backup_m<version>) and rolls back unless exactly 68
-- rows changed.
-- Privacy (Rule 10 a3): course codes; no student or staff detail. No person entered these rows (a queue load).
-- ROLLBACK: kb/migrations/2026-12-23_s866n_chabot_lettered_number_code_rekey_rollback.sql

with plan(id, old_code, new_code, kind, fingerprint) as (values
  (35453::bigint, 'BB 13', 'ATHL BB13', 'objective', 'bc59a8634d871913612aef9c2db659a3'),
  (35454, 'BB 13', 'ATHL BB13', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36349, 'FT 1', 'ATHL FT1', 'objective', '920b4943609ba4e851d5c0a0fce10a58'),
  (36350, 'FT 1', 'ATHL FT1', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36433, 'MCC 7', 'ATHL MCC7', 'objective', '625436881c983d08155c2e69bed1d011'),
  (36434, 'MCC 7', 'ATHL MCC7', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36451, 'MS 15', 'ATHL MS15', 'objective', 'e4c57848b1d2e17b88da3be2e66de2f1'),
  (36452, 'MS 15', 'ATHL MS15', 'slo', '79fc04a0a0d83b3158cbe2e625f58b88'),
  (35101, 'MT 19', 'ATHL MT19', 'objective', '80ce47e14caaa334e3fb0c5d4524e8b8'),
  (35102, 'MT 19', 'ATHL MT19', 'slo', 'b2d7edd716aa3ee83fc92a3ab202f849'),
  (35237, 'SB 12', 'ATHL SB12', 'objective', '8f99988286927dc5d4fc4dcdac9a8fb4'),
  (35238, 'SB 12', 'ATHL SB12', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36639, 'TK 16', 'ATHL TK16', 'objective', '12ce9b2f004e50a05f5011aa9ee2672e'),
  (36640, 'TK 16', 'ATHL TK16', 'slo', '3edac13e825ca4435ff2295d18ac34d9'),
  (35289, 'TK 17', 'ATHL TK17', 'objective', '00cc83b15bee02a73a9d580951e33f6f'),
  (35290, 'TK 17', 'ATHL TK17', 'slo', 'd92d7e8cc272bed3dbc662715eb52e8c'),
  (35969, 'WCC 6', 'ATHL WCC6', 'objective', '85b07814c102a9e298a936e969ad018c'),
  (35970, 'WCC 6', 'ATHL WCC6', 'slo', '0a569d99bfea9a61a7a54c69372ec448'),
  (35979, 'WR 5', 'ATHL WR5', 'objective', 'b0122a4c1fcd00604663651166ff2bbc'),
  (35980, 'WR 5', 'ATHL WR5', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36655, 'WS 14', 'ATHL WS14', 'objective', '7b68be9ebb7e659f5bd95afaca0365cc'),
  (36656, 'WS 14', 'ATHL WS14', 'slo', '79fc04a0a0d83b3158cbe2e625f58b88'),
  (35305, 'WT 18', 'ATHL WT18', 'objective', '20c1558698027b70b46731a68f44832b'),
  (35306, 'WT 18', 'ATHL WT18', 'slo', 'd82d4161e01ece7cc4e1c97d4bb9855a'),
  (34777, 'BAL 1', 'DANC BAL1', 'objective', 'f288a294c2970538b473350155b3c5f5'),
  (34778, 'BAL 1', 'DANC BAL1', 'slo', '2060891622f960d90c25b642c50d73bc'),
  (35383, 'AQA 1', 'PEAC AQA1', 'objective', '5c8b9dd65bcff922c68232599a0d9780'),
  (35384, 'AQA 1', 'PEAC AQA1', 'slo', 'a8a867269ed62088d2772447dd354abc'),
  (36067, 'ARH 1', 'PEAC ARH1', 'objective', '4aa629290f7120306ba98407001a320f'),
  (36068, 'ARH 1', 'PEAC ARH1', 'slo', 'c15a94ff1cb845728cc4bb31cab819f1'),
  (36127, 'BAD 1', 'PEAC BAD1', 'objective', '303940df334d362b09029dcfe24d7c4f'),
  (36128, 'BAD 1', 'PEAC BAD1', 'slo', 'd99f2404e2f26d8a6868f0048747a78d'),
  (34787, 'BSK 1', 'PEAC BSK1', 'objective', '851e7b91b52e232b99b723bc1fb4df71'),
  (34788, 'BSK 1', 'PEAC BSK1', 'slo', '974c5ec712d67a0639ecf9a61ce8f75b'),
  (34895, 'DIS 1', 'PEAC DIS1', 'objective', '36ff78bcc3d4f9b94d71c8b027acc1f8'),
  (34896, 'DIS 1', 'PEAC DIS1', 'slo', 'dd56e1b7b1f6e4db7829ef46b220a0ca'),
  (34989, 'FFL 1', 'PEAC FFL1', 'objective', 'b1f13a1938570759f0dc5c33da35abb0'),
  (34990, 'FFL 1', 'PEAC FFL1', 'slo', 'dd56e1b7b1f6e4db7829ef46b220a0ca'),
  (36357, 'FTS 1', 'PEAC FTS1', 'objective', 'def3e39ff7585591325c229382749e0c'),
  (36358, 'FTS 1', 'PEAC FTS1', 'slo', 'dd56e1b7b1f6e4db7829ef46b220a0ca'),
  (35007, 'FUN 1', 'PEAC FUN1', 'objective', 'a1dc76b065dbe1e016da768287810080'),
  (35008, 'FUN 1', 'PEAC FUN1', 'slo', 'faf6bab312a6d3c4c583778cff10fb1a'),
  (36395, 'HTA 1', 'PEAC HTA1', 'objective', '959e44870c73b3640299f18a576138f5'),
  (36396, 'HTA 1', 'PEAC HTA1', 'slo', 'dfed151c5a5e92c98fbf142124028aa2'),
  (36415, 'JUD 1', 'PEAC JUD1', 'objective', 'd29c7a3797c720a4ed406d9aa95ae018'),
  (36416, 'JUD 1', 'PEAC JUD1', 'slo', 'dd56e1b7b1f6e4db7829ef46b220a0ca'),
  (35757, 'LSF 1', 'PEAC LSF1', 'objective', 'f906644e54c5a0a43b0719a0d4494545'),
  (35758, 'LSF 1', 'PEAC LSF1', 'slo', '1ee22944b9a7b991b19e91a8c6b9525e'),
  (35867, 'PIL 1', 'PEAC PIL1', 'objective', '5dd15a03665a670ee50bcc84052455ed'),
  (35868, 'PIL 1', 'PEAC PIL1', 'slo', '900a814ea61eb5116ba740d8b072ebb6'),
  (35247, 'SOC 1', 'PEAC SOC1', 'objective', '1f8812f3f6173c446b43e453fa44d025'),
  (35248, 'SOC 1', 'PEAC SOC1', 'slo', 'dd56e1b7b1f6e4db7829ef46b220a0ca'),
  (35261, 'SWM 1', 'PEAC SWM1', 'objective', '64953ce4a8b34c3b9c917e7b352b38e1'),
  (35262, 'SWM 1', 'PEAC SWM1', 'slo', 'e0df8d8a4ba461195c9c1a3d4d3e64ff'),
  (35937, 'TEN 1', 'PEAC TEN1', 'objective', 'b1c0112c5d2d09f6316b017a2b5b8d59'),
  (35938, 'TEN 1', 'PEAC TEN1', 'slo', '51f61bb5f22e3fb812931545550d88e1'),
  (35965, 'TKD 1', 'PEAC TKD1', 'objective', '0a958dc76e777775c15efe04018405de'),
  (35966, 'TKD 1', 'PEAC TKD1', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (35293, 'WAP 1', 'PEAC WAP1', 'objective', '240ed9894293a42c2f5435f8924f789f'),
  (35294, 'WAP 1', 'PEAC WAP1', 'slo', 'd2fc6d4f1f8c029ae453957a8593e862'),
  (36645, 'WEI 1', 'PEAC WEI1', 'objective', 'b641378c3158d1e874f53a89350f62f8'),
  (36646, 'WEI 1', 'PEAC WEI1', 'slo', 'c5783b03e29a74a9b4bf9be381579ae7'),
  (36653, 'WLK 1', 'PEAC WLK1', 'objective', '49e5868e214e5784c13e466e79403506'),
  (36654, 'WLK 1', 'PEAC WLK1', 'slo', '757ed0213cfa5614e6f29f06b3049ac6'),
  (35303, 'WOW 1', 'PEAC WOW1', 'objective', '350fa14a8b6204dfb0a9b48c76d0a31b'),
  (35304, 'WOW 1', 'PEAC WOW1', 'slo', '55551956ffd1974cb5ea24cc6baf34c5'),
  (35981, 'YOG 1', 'PEAC YOG1', 'objective', '726fff2571bdaa87c9cf2d70fd81a6f6'),
  (35982, 'YOG 1', 'PEAC YOG1', 'slo', 'd7f9880ce24d2eb1ef846ebb71648ed0')
),
target as (
  select o.id, p.new_code
  from public.course_outcomes o join plan p on p.id = o.id
  where o.college = 'Chabot College' and o.course_code = p.old_code and o.read_run = 44472580748
    and o.fingerprint = p.fingerprint and o.kind = p.kind and o.source_system = 'curriqunet'
),
cut as (
  select count(*) as n from public.course_outcomes o
  where o.college = 'Chabot College' and o.course_code in (select old_code from plan)
),
taken as (
  select count(*) as n from public.course_outcomes o join plan p on p.new_code = o.course_code
  where o.college = 'Chabot College'
),
guard as (
  select (select count(*) from target) = 68 and (select n from cut) = 68 and (select n from taken) = 0 as ok,
     (select count(*) from target) as target_rows, (select n from cut) as cut_rows, (select n from taken) as taken_rows
),
moved as (
  update public.course_outcomes o
  set course_code = t.new_code
  from target t, guard g
  where g.ok and o.id = t.id
  returning o.id
)
select case when g.ok and (select count(*) from moved) = 68
            then jsonb_build_object('updated', (select count(*) from moved),
                                    'ids', (select jsonb_agg(id order by id) from moved))
            else ('refused by the guard: target rows ' || g.target_rows || ' (want 68), rows of the college under a '
                  || 'planned cut code ' || g.cut_rows || ' (want 68), rows already at a planned full code '
                  || g.taken_rows || ' (want 0)')::int::text::jsonb
       end as result
from guard g;

-- Read back: expect 68 and 0 (FT 1 may later hold Fire Technology's own course, outline 8924; it is not football's).
--   select count(*) filter (where course_code ~ '^(ATHL|DANC|PEAC) [A-Z]{2,4}[0-9]') full_code,
--          count(*) filter (where course_code in ('AQA 1', 'BB 13', 'BAL 1')) cut
--   from public.course_outcomes where college = 'Chabot College';
