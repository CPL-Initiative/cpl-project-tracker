-- declared-rows: public.cobi_nav 1
-- declared-rows: public.cobi_nav_log 1
-- The My CPL Stories tab leaves the public side menu (Sky 877). The menu shows an item to everyone until a cobi_nav row
-- narrows it, and this tab (#cpl-stories, cpl_stories.js) never got its row, so every visitor saw it. Its lane rules the
-- access: "a COBI side-menu tab, behind the team phrase or a magic link only" (docs/reference/lanes/my-cpl-stories.md).
-- audience signed_in is that rung: the team phrase or a personal link, the same two that cpl_stories_read lets in
-- (team_pass_ok() or is_allowed_reviewer()). label, parent and sort_order stay NULL, so the item keeps its name and its
-- place from code (nav_groups.js, Sierra & Team Tools). Display only: no visitor could read a story before or after.
-- The CSM Workspace has no row on purpose: a signed-out teammate asks for access on that page.
-- Insert only, a new key, so nothing of Sam's moves; if a row for the tab is there by then, it wins.
-- cobi_nav_log is the menu's own history: a trigger writes one line there for each row this file adds. The first run (#5433,
-- run 51712243339) did not declare it, and the safety nets undid the whole file.
-- Rollback: 2026-12-25_s877_cpl_stories_menu_row_rollback.sql.
insert into public.cobi_nav (kind, key, label, parent, sort_order, hidden, orgs, pinned, audience, updated_by, updated_at)
values ('tab', 'cpl-stories', null, null, null, false, null, false, 'signed_in', 'menu-s877@bot', now())
on conflict (kind, key) do nothing;
