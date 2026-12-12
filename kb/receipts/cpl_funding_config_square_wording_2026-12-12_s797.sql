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
-- ROLLBACK: the same statement with the two replace() pairs swapped (or Edit on the tab).
update public.cpl_funding_config
set config = replace(replace(config::text,
      'The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks the third, the Veteran Star.',
      'The numbered square before each name shows which of the four minimum conditions the institution meets, read like a page: 1 upper left, 2 upper right, 3 lower left, 4 lower right. A star marks the Veteran Star.'),
      'The numbered pie before each name shows which of the three minimum conditions the institution meets, and a star marks whether the college has achieved Veteran Star status, which is one of the qualifying conditions.',
      'The numbered square before each name shows which of the four minimum conditions the institution meets, read like a page: 1 upper left, 2 upper right, 3 lower left, 4 lower right. A star marks the Veteran Star.')::jsonb
where id = 'default' and updated_at = '2026-12-10 22:44:11.636058+00';
