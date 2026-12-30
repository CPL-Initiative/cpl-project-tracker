-- Undo of 2026-12-30_s880_exhibit_search_indexes.sql: the search goes back to reading every exhibit for every word.
drop index if exists public.chatbox_exhibits_word_count_fts;
drop index if exists public.chatbox_exhibits_topic_english_fts;
drop index if exists public.chatbox_exhibits_topic_simple_fts;
