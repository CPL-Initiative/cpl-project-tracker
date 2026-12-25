-- declared-rows: public.cobi_nav 1
-- declared-rows: public.cobi_nav_log 1
-- Rollback of 2026-12-25_s877_cpl_stories_menu_row.sql: the tab shows to every visitor again. Only this cohort's row goes;
-- once a person saves the menu the row carries their address, and it stays.
delete from public.cobi_nav where kind = 'tab' and key = 'cpl-stories' and updated_by = 'menu-s877@bot';
