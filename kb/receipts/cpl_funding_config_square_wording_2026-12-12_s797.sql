-- S797 SkyHeron, 2026-12-12: the dashboard paragraph names the four-part square, not the three-slice pie.
-- Sam, 2026-12-12 in chat, answering "Should I make the same wording change to the paragraph's saved text on the
-- live page?": "fine". Ships with #4659 (the square): apply after #4659 merges, so the words and the glyph change together.
-- Rule 10: one guarded UPDATE; the guard is updated_at as read (2026-12-10 22:44:11.636058+00): a save by anyone since
-- makes it update nothing (re-read and retry). Three saved strings change; nothing else in the config moves.
-- BEFORE (read 2026-12-12 ~15:40Z through the Supabase MCP):
--   Scenario 3 text.college_intro and Scenario 4 text.college_intro end "... The numbered pie before each name shows which
--   of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star. Click an
--   institution to see more detail."
--   Scenario 4 text.x_table_intro ends "... The numbered pie before each name shows which of the three minimum conditions
--   the institution meets, and a star marks whether the college has achieved Veteran Star status, which is one of the
--   qualifying conditions."
-- ROLLBACK (COBIx on #4659: a swapped replace() cannot undo this, since two old sentences became one new one): set each
-- path back to its BEFORE string, guarded on the updated_at the apply leaves (record it on this receipt when applied):
--   update public.cpl_funding_config set config =
--     jsonb_set(jsonb_set(jsonb_set(config,
--       '{projects,cpl-implementation,scenarios,Scenario 3,text,college_intro}', to_jsonb($b$Per college potential funds (max funds) and the FTES targets on which the funding is based are listed below. Max funds are based on measurable outcomes and allocated as credit and noncredit subtotals, shown as Max CR Funds and Max NC Funds. The Curr (current) columns show the funding qualifying so far. The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star. Click an institution to see more detail.$b$::text)),
--       '{projects,cpl-implementation,scenarios,Scenario 4,text,college_intro}', to_jsonb($b$Per college potential funds (max funds) and the FTES targets on which the funding is based are listed below. Max funds are based on measurable outcomes and allocated as credit and noncredit subtotals, shown as Max CR Funds and Max NC Funds. The Funds Qualified So Far columns show the funding qualifying to date. The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star. Click an institution to see more detail.$b$::text)),
--       '{projects,cpl-implementation,scenarios,Scenario 4,text,x_table_intro}', to_jsonb($b$The Dashboard lists the potential funding and FTES for each institution. The Max Funds column lists the potential funding to be awarded for both credit and noncredit CPL priorities. Funds Qualified So Far shows the funding colleges qualify for to date. Click a college row to see details for each priority. The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks whether the college has achieved Veteran Star status, which is one of the qualifying conditions.$b$::text))
--   where id = 'default' and updated_at = '2026-12-12 16:06:17.326217+00';
update public.cpl_funding_config
set config = replace(replace(config::text,
      'The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star.',
      'The numbered square before each name shows which of the four minimum conditions the institution meets, read like a page: 1 upper left, 2 upper right, 3 lower left, 4 lower right. A star marks the Veteran Star.'),
      'The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks whether the college has achieved Veteran Star status, which is one of the qualifying conditions.',
      'The numbered square before each name shows which of the four minimum conditions the institution meets, read like a page: 1 upper left, 2 upper right, 3 lower left, 4 lower right. A star marks the Veteran Star.')::jsonb
where id = 'default' and updated_at = '2026-12-10 22:44:11.636058+00';
-- APPLIED (S798 SkyPlover, 2026-12-12 16:06Z, after #4659 merged at 16:05Z). Pre-apply read: the three live strings equal
-- the BEFORE strings above and updated_at was still 2026-12-10 22:44:11.636058+00; exactly three strings in the whole
-- config held "numbered pie" (these three paths). The repo's Supabase guard refuses a statement containing replace(),
-- so the apply wrote the same three new strings with jsonb_set at their paths, guarded on that updated_at and on each
-- old sentence still being present. 1 row updated. Read back: all three end in the square sentence; no "numbered pie"
-- left in the config. Post-apply updated_at: 2026-12-12 16:06:17.326217+00 (the ROLLBACK above guards on this value).
-- THE STATEMENT RUN (S798, 16:06Z; COBIx on #4662 asked that the exact apply stay on the receipt), with the three new
-- strings abbreviated here as NEW_S3, NEW_S4, NEW_X4: each is its BEFORE string above with the pie sentence swapped for
-- "The numbered square before each name shows which of the four minimum conditions the institution meets, read like a
-- page: 1 upper left, 2 upper right, 3 lower left, 4 lower right. A star marks the Veteran Star."
--   update public.cpl_funding_config set config =
--     jsonb_set(jsonb_set(jsonb_set(config,
--       '{projects,cpl-implementation,scenarios,Scenario 3,text,college_intro}', to_jsonb(NEW_S3::text)),
--       '{projects,cpl-implementation,scenarios,Scenario 4,text,college_intro}', to_jsonb(NEW_S4::text)),
--       '{projects,cpl-implementation,scenarios,Scenario 4,text,x_table_intro}', to_jsonb(NEW_X4::text))
--   where id = 'default' and updated_at = '2026-12-10 22:44:11.636058+00'
--     and config#>>'{projects,cpl-implementation,scenarios,Scenario 3,text,college_intro}' like '%The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star. Click an institution to see more detail.'
--     and config#>>'{projects,cpl-implementation,scenarios,Scenario 4,text,x_table_intro}' like '%which is one of the qualifying conditions.'
--   returning updated_at;   -- 1 row, 2026-12-12 16:06:17.326217+00
