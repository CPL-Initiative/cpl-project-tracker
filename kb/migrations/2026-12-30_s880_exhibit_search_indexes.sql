-- Three indexes for Sierra's exhibit search, search_exhibits_by_topic_v2 (S880, 2026-12-30).
--
-- Why: the search ran past its 5-second limit in 23 of the 40 calls logged from 2026-12-18 to 2026-12-30, and each time she
-- waited those seconds out before the older search answered in its place. For every word of a question it counts the exhibits that
-- hold the word, and no index fits the expression it counts by, so each count works out the searchable text of all 12,421 exhibits
-- again. Six words took 2.5 seconds on the quiet live database (2026-12-30, 01:04Z).
--
-- Each index is the function's own expression, letter for letter without the table's alias. tests/sierra_exhibit_search_indexes
-- .test.js holds the two together. The function is not touched, so its answers stay as they are: on a private copy of the live
-- exhibits, 30 questions of 1 to 15 words gave the same rows in the same order, the slowest in 3,822 ms before and 34 ms after.
--
-- It adds no row and changes none: no declared-rows line. Undo: the _rollback.sql beside this file.
-- 1. The count for each word.
create index if not exists chatbox_exhibits_word_count_fts on public.chatbox_exhibits using gin
  ((to_tsvector('english', cx_search_norm(exhibit_title) || ' ' || cx_search_norm(discipline))
    || to_tsvector('simple', cx_search_norm(exhibit_title) || ' ' || cx_search_norm(discipline))));
-- 2. The rows for the longer words, by their stem.
create index if not exists chatbox_exhibits_topic_english_fts on public.chatbox_exhibits using gin
  ((setweight(to_tsvector('english', cx_search_norm(exhibit_title)), 'A')
    || setweight(to_tsvector('english', cx_search_norm(discipline)), 'B')));
-- 3. The rows for short words and initials, as typed.
create index if not exists chatbox_exhibits_topic_simple_fts on public.chatbox_exhibits using gin
  ((setweight(to_tsvector('simple', cx_search_norm(exhibit_title)), 'A')
    || setweight(to_tsvector('simple', cx_search_norm(discipline)), 'B')));
analyze public.chatbox_exhibits;
