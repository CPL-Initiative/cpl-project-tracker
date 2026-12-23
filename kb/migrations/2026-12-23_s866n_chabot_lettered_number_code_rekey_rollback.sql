-- declared-rows: public.course_outcomes 68
-- Rollback for 2026-12-23_s866n_chabot_lettered_number_code_rekey.sql: puts the cut course code back on the 68 Chabot College
-- outline rows it moved (PEAC AQA1 to AQA 1, ATHL BB13 to BB 13, DANC BAL1 to BAL 1). The forward run's backup table
-- (course_outcomes_backup_m<version>) holds each whole row as it stood; this file restores the one column from the
-- plan. It touches only a listed id that still carries its planned full code. If a later load or a person has
-- changed one of the 68, fewer rows match, and the runner refuses the whole file on the declared count: lower the
-- count to the rows that still match, or restore from the backup table. Remove
-- kb/course_outcomes/chabot/code_rekey_plan_s866n.json in the same PR, or the loader keeps posting the full code.
with plan(id, new_code, old_code) as (values
  (35453::bigint, 'ATHL BB13', 'BB 13'),
  (35454, 'ATHL BB13', 'BB 13'),
  (36349, 'ATHL FT1', 'FT 1'),
  (36350, 'ATHL FT1', 'FT 1'),
  (36433, 'ATHL MCC7', 'MCC 7'),
  (36434, 'ATHL MCC7', 'MCC 7'),
  (36451, 'ATHL MS15', 'MS 15'),
  (36452, 'ATHL MS15', 'MS 15'),
  (35101, 'ATHL MT19', 'MT 19'),
  (35102, 'ATHL MT19', 'MT 19'),
  (35237, 'ATHL SB12', 'SB 12'),
  (35238, 'ATHL SB12', 'SB 12'),
  (36639, 'ATHL TK16', 'TK 16'),
  (36640, 'ATHL TK16', 'TK 16'),
  (35289, 'ATHL TK17', 'TK 17'),
  (35290, 'ATHL TK17', 'TK 17'),
  (35969, 'ATHL WCC6', 'WCC 6'),
  (35970, 'ATHL WCC6', 'WCC 6'),
  (35979, 'ATHL WR5', 'WR 5'),
  (35980, 'ATHL WR5', 'WR 5'),
  (36655, 'ATHL WS14', 'WS 14'),
  (36656, 'ATHL WS14', 'WS 14'),
  (35305, 'ATHL WT18', 'WT 18'),
  (35306, 'ATHL WT18', 'WT 18'),
  (34777, 'DANC BAL1', 'BAL 1'),
  (34778, 'DANC BAL1', 'BAL 1'),
  (35383, 'PEAC AQA1', 'AQA 1'),
  (35384, 'PEAC AQA1', 'AQA 1'),
  (36067, 'PEAC ARH1', 'ARH 1'),
  (36068, 'PEAC ARH1', 'ARH 1'),
  (36127, 'PEAC BAD1', 'BAD 1'),
  (36128, 'PEAC BAD1', 'BAD 1'),
  (34787, 'PEAC BSK1', 'BSK 1'),
  (34788, 'PEAC BSK1', 'BSK 1'),
  (34895, 'PEAC DIS1', 'DIS 1'),
  (34896, 'PEAC DIS1', 'DIS 1'),
  (34989, 'PEAC FFL1', 'FFL 1'),
  (34990, 'PEAC FFL1', 'FFL 1'),
  (36357, 'PEAC FTS1', 'FTS 1'),
  (36358, 'PEAC FTS1', 'FTS 1'),
  (35007, 'PEAC FUN1', 'FUN 1'),
  (35008, 'PEAC FUN1', 'FUN 1'),
  (36395, 'PEAC HTA1', 'HTA 1'),
  (36396, 'PEAC HTA1', 'HTA 1'),
  (36415, 'PEAC JUD1', 'JUD 1'),
  (36416, 'PEAC JUD1', 'JUD 1'),
  (35757, 'PEAC LSF1', 'LSF 1'),
  (35758, 'PEAC LSF1', 'LSF 1'),
  (35867, 'PEAC PIL1', 'PIL 1'),
  (35868, 'PEAC PIL1', 'PIL 1'),
  (35247, 'PEAC SOC1', 'SOC 1'),
  (35248, 'PEAC SOC1', 'SOC 1'),
  (35261, 'PEAC SWM1', 'SWM 1'),
  (35262, 'PEAC SWM1', 'SWM 1'),
  (35937, 'PEAC TEN1', 'TEN 1'),
  (35938, 'PEAC TEN1', 'TEN 1'),
  (35965, 'PEAC TKD1', 'TKD 1'),
  (35966, 'PEAC TKD1', 'TKD 1'),
  (35293, 'PEAC WAP1', 'WAP 1'),
  (35294, 'PEAC WAP1', 'WAP 1'),
  (36645, 'PEAC WEI1', 'WEI 1'),
  (36646, 'PEAC WEI1', 'WEI 1'),
  (36653, 'PEAC WLK1', 'WLK 1'),
  (36654, 'PEAC WLK1', 'WLK 1'),
  (35303, 'PEAC WOW1', 'WOW 1'),
  (35304, 'PEAC WOW1', 'WOW 1'),
  (35981, 'PEAC YOG1', 'YOG 1'),
  (35982, 'PEAC YOG1', 'YOG 1')
),
back as (
  update public.course_outcomes o
  set course_code = p.old_code
  from plan p
  where o.id = p.id and o.college = 'Chabot College' and o.course_code = p.new_code
  returning o.id
)
select count(*) as restored from back;
-- Read back: expect 8 (two rows under each of the four codes named).
--   select count(*) from public.course_outcomes where college = 'Chabot College' and course_code in ('AQA 1', 'BB 13', 'BAL 1', 'SOC 1');
