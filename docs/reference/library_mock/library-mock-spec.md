# COBI Library mock: handoff for Sky

This note is for Sky, the Claude Code session that builds and merges COBI. Sam approved the Library mock on 2 December 2026 and asked that it be written up so the live Library can be built to match it.

The approved mock is here: [COBI Library: a mock](https://cursor.com/canvas/store-da258ae9-34c5-456f-96c1-3097eba40cd2/c46da92f-8708-45ab-90d6-2441b1176e31).

The live site is the COBI Library on [cpl-initiative.github.io/cpl-project-tracker](https://cpl-initiative.github.io/cpl-project-tracker/), under the Library view (`#library`). The work lives mainly in `library.js` and `commons_list.js` in the `CPL-Initiative/cpl-project-tracker` repo. Line numbers below are on `origin/main` `4da38efecf` (2 December 2026).

This package is a mock with sample data. It is not the live Library and must not be treated as a live data export. It contains no staff email addresses and no student data.

## Summary

The mock redesigns only the Library. The COBI site header and the COBI site menu are not being redesigned and should stay as they are on the live site.

The Library should feel quieter at the top and easier to stay on. A person finds a document, opens it without leaving the page, can share a team-only link, can replace a file, and can publish it after checking the record. All ordinary text uses one smaller size, except the Library title. View names look like tabs, not like a row of links. The list is a wide, wrapping list with a “Grouped with” column instead of a “Not in a project” group header. Document titles are bold and are not links. Open, Publish, and Replace sit on each row. Open brings up a resizable bar at the bottom of the page. Open full page opens a second, taller bar on top of that, not a new browser tab. Copy link copies the address the live Library already uses for a piece and shows a short “Link copied to clipboard” message. Publish and “Ask a session to redraft” each show a progress bar until they finish. Kind is shown as “Video” in the interface; the Status column shows the workflow state, such as Draft or Approved; Public is a tag on the title, not a status.

The mock’s Replace walk-through is only a look-and-feel demo. The live build must use the Replace engineering in the section below, not the mock’s hardcoded Confirm.

## Scope

- Build the live Library to match this mock’s look and behavior, together with the Replace engineering in this note.
- Do not redesign the COBI site header or the COBI site navigation.
- Keep the Library in COBI’s own look: Source Sans 3 for body text, Playfair Display for the page title, seal blue, cobalt, and the Chancellor’s Office muted gold.
- The shortened list in the mock is only a 15-row sample drawn from the live Library. The live Library still has 62 pieces and should keep its real records.

## Approved changes

Use this as a build checklist.

- [ ] **View tabs.** List, Cards, and Knowledge Base look like real tabs, not like links. They have a tab outline and a top border. Unselected tabs use a light Chancellor’s Office muted gold (a soft gold, in the mock `#F5E6B5`). The selected tab uses a slightly deeper gold (in the mock `#E8C35A`), the page showing through under it, and a cobalt top accent (`#0047AB`). Tab labels are dark blue (seal `#002F6D`), normal weight, 13px, with no underline. Do not add a second Memory tab inside the Library; reuse the existing site Memory tab at `#memory` (see Nice to have).

- [ ] **One common text size.** All ordinary text is 13px, including table headers, table cells, tags, chips, the open piece’s title in the bar, and the final Publish confirm. The only exception is the Library page title, which stays large (32px in the mock, Playfair Display, bold).

- [ ] **No line under the title.** There is no descriptive sentence under the word “Library.”

- [ ] **Find a document.** The search box is labelled “Find a document.” Its placeholder is “Find a document, or drop a file.” A person can type to search, drop a file onto the box, or use “Browse to attach.” “Browse to attach” sits inside the box, near the right edge, as an underlined link. The typed text is padded so it never runs under that link. While a file is dragged over the box, the box highlights and shows “Drop to add a document.” Dropping or choosing a file may collect a file or a link for the Publish form. This work must not add a Storage upload. The live Library still holds a link, never the bytes (`library.js` 13–16).

- [ ] **List columns.** The list columns are Title, Grouped with, Kind, Made for, Status, and Updated. Every column can be resized by dragging its right edge, and can be sorted by pressing the column name, with an up or down arrow on the sorted column. Title is bold and is not clickable (not blue, not a link). The “Grouped with” column shows the group name, or “None” when the piece is not grouped with another. There is no “Not in a project” group header. Status shows the workflow state (Draft or Approved). Public is a tag on the title (for example “ · Public”), not a value in the Status column. Team only is not a status value. All table text is 13px. The first column is left-aligned; the other columns are centered. Kind is shown as “Video” in the interface when the record’s kind is film.

- [ ] **Header row.** The header is one solid pale cobalt strip, color `#E6EEF7`, from edge to edge, with no white gaps inside or between the labels. Keep the real table on the live site. The Library List is already a real table in `commons_list.js` (header row at 722–751, `th` with `scope="col"`, sort state `aria-sort` at 739, resize grip on the header cell). The Library list uses prefix `libl-` (`library.js` `listSpec()` at 3873). Paint `#E6EEF7` on `thead th`. Do not rebuild this header as a CSS grid of divs. The white gaps in the mock were a canvas-host styling issue only; the live site does not have that problem (`border-collapse: collapse` and an opaque header background already leave no gap). Title wrap and full width are a separate, real fix: with wrap off, `.libl-open` uses `overflow: hidden` and `text-overflow: ellipsis` (`commons_list.js` 1505–1506, and 1528), and the side panel can take up to 760px (1589). Do that wrap and full width on the real table (the list already supports a wrap mode).

- [ ] **Row actions.** Each piece that already has a link (and is not waiting for a Claude draft) has Open, Publish (or Unpublish when it is already public), and Replace with a new version, as ordinary underlined text links. Live Replace must open the piece that was clicked (see Mock-only, and the engineering section).

- [ ] **Open, in a bottom bar.** Open does not leave the page. A bar slides up from the bottom, fills about half the screen, and can be resized. It has a title, Close, Open full page, and Copy link. The list stays visible above the bar. Opening another piece swaps what the bar shows. Close puts the list back in full.

- [ ] **Open full page.** Open full page must not open a new browser tab. It opens a second, taller bottom bar, about 90% of the height, that shows the whole document, with its own title and Close. Close returns to the first bar and the list. The first bar stays underneath. The link is underlined because it opens a bar.

- [ ] **Copy link.** Copy link sits beside Open full page in both bars. It is blue with no underline, because it does not open a bar. Clicking it copies the address of the piece in the form the live Library already uses, which is whatever `viewFromHash` in `library.js` 349–353 already opens. Do not invent a new `#library/<slug>` address for this. A small toast near the link reads “Link copied to clipboard,” in the common 13px size, and fades after about two seconds. A note in the same size reads: “Team only until published. People need the phrase to open it.” That note stays; Team only is not used as a Status value.

- [ ] **Edit details.** In the bottom-bar view of a piece there is an “Edit details” link that opens the same details form used when publishing (title, short summary, audience, owner as first name and role only, and an optional note). The Replace step reuses details such as the version name and what changed, as in the engineering section. The record’s “Link to the file” in Edit becomes read-only (see engineering).

- [ ] **Publish.** Publish is on each piece and in the bottom bar. It opens the Publish step in the bar. Every field is prefilled with a best guess from the document’s name and contents, and every field stays editable. A line in the common size reads: “Filled in from the document. Check and change anything before you publish.” After the form come a preview, the safety checkbox, Publish, and Cancel. The checkbox wording is exactly: “I was careful and only the appropriate staff contact details were included and no student data is included.” After a successful publish, the piece shows a Public tag on the title, and Publish becomes Unpublish. Status stays the workflow state (Draft or Approved) and does not become Public.

- [ ] **Progress bars.** “Ask a session to redraft” and the final Publish confirm each take time. Each one opens a progress bar in the bottom bar, in the common 13px size, with a percent, and runs until it completes (about five to eight seconds in the mock). Redraft steps: Sent, Redrafting, New version ready. Publish steps: Checking, Publishing, Live on the public Library. When it finishes, show a done message and a link to the result (“The new version is ready.” with “Open the new version,” or “It’s live on the public Library.” with “Open the public page”). Those result links open the taller full-page bar. A piece is marked Public only after publish finishes.

- [ ] **Replace with a new version.** This puts a new file in place. The new file becomes Current in the versions table. Earlier versions stay listed under it, with a way to Restore. This is not the same as “Ask a session to redraft,” which sends the piece to a session to rewrite and does not put a new file in place. The mock’s Confirm on Funding in Motion is a hardcoded walk-through only; build the live action from the engineering section below.

- [ ] **Versions table.** Versions and cuts are listed in a real table, with the same pale cobalt header treatment as the list (`thead th` at `#E6EEF7`). The current file is marked Current. Earlier versions stay listed, with date, who, label, what changed, Open, and Restore (see engineering).

- [ ] **Ask Sierra.** Restore the original chip: a dark navy pill (seal `#002F6D`), white bold underlined text, fixed at the bottom right. Live pointers: `sierra/sidebar.js` 66–68 and `library.js` 4636–4638; seal navy is `#002F6D` (`index.html` 126).

- [ ] **Knowledge Base.** Unlock is the same as the rest of the Library: ask a teammate who already has the phrase. There is no second sign-in, and nothing pops up over the page. Live wording to change: `library.js` 3959 and 3966 (“with its own sign-in”).

- [ ] **Lock words.** One word, Unlock, plus who to ask for the phrase. No “Sign in,” and no separate sign-in for the Knowledge Base. Nothing covers the Library when the page loads. In `first_light.js`, add `#library` to the skip in `onCommons()` at 2382, same pattern as Commons, and do not consume the day’s greeting (`maybeGreet()` is 2386–2391; `GREET_DELAY_MS` is 650 at 1983).

- [ ] **A quieter top.** Above the list: the view tabs, a folded “Create or remediate a document, or find a document” link, the Find a document box, one filter, and a count. Do not bring back the long row of count chips and tool links.

- [ ] **List and Cards agree.** Both views show the same pieces and the same count. Today Cards is short because `units()` (`library.js` 3754–3762, used at 3940) collapses pieces that share `project` into one card, while the List is one row per record (62 on the list, 55 on the cards). The fix is what the mock already does: Cards lists each piece, with “Grouped with” as metadata, and no longer uses `units()` to hide rows.

- [ ] **Rules for the Library.** One short line under the list, not a long paragraph of procedures.

## Replace a document (engineering)

The mock’s Replace Confirm is a hardcoded walk-through on CPL Funding in Motion only. Do not copy that Confirm into the live site. Staple this engineering from COBIx’s 2 December 2026 Replace note (items 1–9). Visible words follow the approved mock: “Replace with a new version” and “Ask a session to redraft.” The live action opens in the bottom bar, as in the mock, not as a departure from this engineering.

1. **Card action.** “Replace with a new version” sits beside Open and Copy link (`library.js` `sideWords`, and in Details), on every piece that already has a link, except one waiting on a Claude draft. It opens the replace panel for the piece that was clicked.

2. **The panel.** Paste a link (https, hosts from config; warn on a commit-pinned GitHub blob). Show Now and New side by side with a preview (a page in a frame, an MP4 in a player, an image, or else Open to check), the detected kind, and the page title when the browser can read it. Prefill “Name this version.” “What changed” is optional. A plain sentence above the button says the card opens the new version, the current one moves to Version history, and nothing is deleted. For a `public_listed` piece, say it comes off the Public Library until the new version passes its check, and name the button for that case.

3. **Save with database functions, not a browser read-then-write.** Use `cpl_library_replace_version(p_id, p_expected_url, p_url, p_label, p_note, p_by, p_kind)` and `cpl_library_restore_version(p_id, p_index, p_by)`, under the same RLS (`team_pass_ok()` or `is_allowed_reviewer()`). A stale `p_expected_url` returns “Someone changed this a moment ago; reload.” The replace snapshots the current state (url, label, file_name, version, poster, date, size) into `cpl_library.versions` with `replaced_by`, `replaced_at`, and note, then sets url, home, version, file_name, and updated_by. Keep the same id and slug. Existing triggers still write `cpl_library_history` and unlist a listed piece. A record with empty versions gets its current state snapshotted as the first entry. Existing versions entries must still render. Put the migration under `kb/migrations` with a rollback, and a SQL proof like `tests/library_publishing_sql_proof.py`.

4. **Version history.** Current first, then each old version with date, who, label, what changed, Open, and Restore. Restore is itself a recorded replace. Send the reviewer sign-in when present so the history names a person; otherwise require a typed name, asked once per browser.

5. **Edit the record.** “Link to the file” becomes read-only, with “To change the file, use Replace with a new version.” Copy link uses the existing live link form, which is whatever `viewFromHash` in `library.js` 349–353 already opens. That is decided; do not add a new `#library/<slug>` route for Copy link.

6. **Same pass, small.** Recognize tracker github.io pages as the public tracker site (`homeForUrl`, `library.js` 232) and flag commit-pinned blob links as frozen (those links still open). Ask for the typist’s name once per browser, instead of in eight forms (`library.js` 1164, 1232, 1675, 2003, 2294, 2301, 2811, 3671), or use the reviewer sign-in when present. The approved mock wording for the rebuild action is “Ask a session to redraft,” not “Ask Claude to rebuild.”

7. **Config.** `kb/reference/library_replace_config.json` holds the wording, allowed hosts, preview rules, and warning text. No wording hard-coded only in JavaScript.

8. **Tests** (jsdom, beside `tests/library.test.js`): replace on a fixture shaped like the Funding in Motion row (kind `film`, pinned MP4 url, four versions); Now/New preview for a page and an MP4; stale `expected_url` refused; restore; listed piece warning and unlisting; Edit link read-only; the old “Details offers no File a new version” check updated to expect the new action; no anon key or secrets in the page text.

9. **First real use: Funding in Motion.** Do not swap it yourself and do not run SQL against the live row. After merge, Sam presses Replace on that card, id `8b406c1c-5834-4018-ab10-b7b54e363bf0`, and pastes `https://cpl-initiative.github.io/cpl-project-tracker/prototype/funding_video/funding_in_motion_n2.html?full=1` (a built page, so the database kind stays `film`, the interface shows “Video,” and the preview shows a page). A session must not do the swap. Say so on the PR so COBIx can read the live row afterward: url is the n2 page, versions gained the v13 snapshot, and history has a new row.

## Sam’s standing rules for how things look

- Everything clickable is normal-weight cobalt blue (`#0047AB`) at the body size (13px). No bold, filled, or pill buttons for these actions, except the chip for Ask Sierra (which is a restored original) and the final Publish confirm, which may stay a button.
- Underline a link only if it opens a side bar or a bottom bar (Open, Open full page, Publish, Edit details, Replace, Browse to attach, Close, and the done-state result links).
- Sort-only controls (column names) are blue with no underline.
- Copy link is blue with no underline, because it does not open a bar.
- View tabs are not styled as links: they use the gold tab treatment and dark blue text, with no underline.
- Nothing that is not clickable is blue or underlined.
- In tables, the first column is left-aligned and the rest are centered.
- The list uses the full width, and titles wrap.

## What “Grouped with” means (decided)

Sam decided on 2 December 2026: keep the column and rename the visible label to “Grouped with.” That is settled.

On the live Library, this is not the workplan projects list. It is a free-text field on the Library record, `cpl_library.project`, added in the schema at `kb/supabase_cpl_library.sql` line 275. The database column name stays `cpl_library.project`. Do not rename the column.

It is set on “Edit this record” (`library.js` line 1159, input `#le-project`). The help text says pieces that share a project show as one card: a visual and the document it was built from, a deck and its script. Save writes it in the PATCH body (`library.js` line 4206). Autocomplete is `projectNames()` at 1137–1140 and the `lib-projects` datalist at 1144–1145 and 1159. Some new pieces also get a value when they are created, for example `"{college}: CPL Opportunity Analysis"` (`library.js` 4123, 4125, 4133).

What reads it: Cards view today groups pieces that share the same value into one card (`library.js` `units()` at 3754–3762, used at 3940). List view today bands rows by that value, with no value under “Not in a project” (`listSpec().bands` at 3891–3898). The side panel shows “Project: …” when it is set (line 3865). Find includes the value in the haystack at 798 and at `listSpec().hay` 3890 (`findLabel` 3884). Nothing else on the site uses this Library field as a join or foreign key.

A signed-out walk on 2 December 2026 showed two bands on the visible list — “CPL Funding” (2 pieces) and “ELL IET CPL” (2 pieces) — with the rest under “Not in a project.” The live Library lists 62 pieces in total.

Sky’s work is to rename the UI label to “Grouped with” in `library.js` and `commons_list.js`: the list no longer bands under “Not in a project,” and that state is a column value of “None”; the side panel label; the “Edit this record” field `#le-project` label; and Find, where a visible label or hint names this field. The approved mock already uses “Grouped with” as the list header and sort label, shows “None” when empty, labels the value “Grouped with:” in the full-page bar, and has no “Not in a project” group header.

## What happens when you click a title on the live Library

Clicking a document title on the live Library is not the same as Open, so the mock keeps titles non-clickable. Open does that work.

In List view, `listOpener` in `commons_list.js` at 1333 makes the title a control that opens or closes the side panel (`commons_list.js` 1352–1364). Open in that panel is a separate link in `panelCard` (`library.js` 3857–3858) that opens the file itself in a new tab when the piece has an address.

In Cards view, the title is a new-tab file link in `pieceRow` (`library.js` 3777–3778), the same destination as Open.

## Kind and Status (decided)

Sam settled both points on 2 December 2026, relayed through COBIx. Build them this way.

**Kind.** Show “Video” everywhere in the interface, including the Kind column, the bottom bar, and Cards. The database value stays `kind = film`, including after the Funding in Motion n2 page replace.

**Status.** The one Status field is the workflow state (Draft or Approved). Public is a tag on the title, not a status value. Team only is not a status value. The bottom-bar note “Team only until published. People need the phrase to open it.” stays.

## Mock-only, do not copy

These behaviors are only in the mock. Do not ship them on the live site.

- Pressing Replace on any row jumps to CPL Funding in Motion. Live Replace must open the piece that was clicked.
- The Replace panel hard-codes `prototype/funding_video/funding_in_motion_n2.html` instead of a paste-a-link field, and its Confirm is a three-line walk-through only.
- The list is a 15-row sample. The live Library keeps its 62 records.
- The mock’s `reviseOpen` box is dead code; the redraft progress bar starts immediately. Do not ship a second, empty redraft form.
- The CSS-grid header in the canvas is a canvas-host workaround only. The live Library keeps real `table` / `thead` / `th scope="col"` headers.

## Nice to have

- **List and Cards counts (62 vs 55).** Cards runs `units()` (`library.js` 3754–3762, used at 3940) and collapses pieces that share `project` into one card; the List is one row per record. Cards should list each piece, with “Grouped with” as metadata, and should no longer use `units()` to hide rows.
- **No First Light pop-up over `#library`.** Add `#library` to `onCommons()` in `first_light.js` at 2382 (same pattern as Commons; do not consume the day’s greeting).
- **Knowledge Base sign-in wording.** Change `library.js` 3959 and 3966 (“with its own sign-in”).
- **Duplicate flag.** Flag both live rows titled “How to confirm and qualify for CPL funding” (`docs/library_lessons.md` around 810; `docs/session_647_handoff.md` around 42). The shortened mock can show one example.
- **Link back to the Priority List.** Add a single link back to `#commons`. Do not redesign the site header.
- **File drop is not a Storage upload.** The drop may collect a file or a link for the Publish form. This work must not add a Storage upload (`library.js` 13–16).
- **Memory.** Reuse the existing site tab at `#memory` (lazy-loading `cpl_memory.js`, `index.html` around 4958 and 17331). Apply the same one-Unlock wording there. Do not add a second Memory tab inside the Library. The mock may keep Memory as a lock-words demonstration.
- **homeForUrl and frozen blob links.** `homeForUrl` at `library.js` 232 still classifies other https URLs, including tracker `github.io` pages, as `"web"`. Recognize tracker pages as the public tracker site, and flag commit-pinned blob links as frozen; those links still open.

## Sam’s standing rules, repeated in short

See the full list above. Clickable text is normal-weight cobalt at 13px. Underline only if it opens a side or bottom bar. Sort-only controls are blue with no underline. Nothing that is not clickable is blue or underlined. Tables are left-aligned in the first column and centered in the rest. The list is full width, and titles wrap.

## Technical notes for Sky

These notes are for implementing the live Library. The summary above is the source of truth for wording and behavior. Pointers are on `origin/main` `4da38efecf`.

**Where to work.** `library.js` (Library records, cards, panel, publish, the `project` field, search). `commons_list.js` (the shared list: row open, side panel, column resize and sort, banding). Schema for the project field: `kb/supabase_cpl_library.sql` line 275. Public site: `https://cpl-initiative.github.io/cpl-project-tracker/#library`.

**Header and body layout.** Keep the real table. Header row: `commons_list.js` 722–751, `th` with `scope="col"`, `aria-sort` at 739, prefix `libl-` from `library.js` `listSpec()` at 3873. Paint `#E6EEF7` on `thead th`. Title wrap and full width are separate: ellipsis at `commons_list.js` 1505–1506. The versions table on the card is also a real table (`library.js` 548 and 884–888).

**Names to use.** “Find a document,” not “Find a piece.” “Browse to attach,” not “Browse.” “Ask a session to redraft,” not “Revise.” “Replace with a new version” is the control that puts a new file in place.

**Publish form fields.** Title, short summary, audience, owner (first name and role only), optional note. Prefill from the document, keep every field editable, then preview and the checkbox. Checkbox text, exactly: “I was careful and only the appropriate staff contact details were included and no student data is included.”

**Progress.** Redraft: Sent, then Redrafting, then New version ready. Publish: Checking, then Publishing, then Live on the public Library. Show a percent. Finish with a done message and a link to the result. Mark the piece Public only when publish has finished. Status stays Draft or Approved.

**Copy link.** Copy the address in the existing live form, whatever `viewFromHash` in `library.js` 349–353 already opens. Show a toast, “Link copied to clipboard,” that fades after about two seconds. Keep the team-only note until the piece is published.

**Ask Sierra.** Dark navy pill, white bold underlined text, bottom right: `sierra/sidebar.js` 66–68, `library.js` 4636–4638, seal `#002F6D` at `index.html` 126.

**Lock.** One Unlock phrase for the Library, Knowledge Base, and Memory. No pop-up over the page on load. Skip First Light on `#library` in `first_light.js` `onCommons()` at 2382.

**Other live pointers still worth keeping.** `homeForUrl` 232; “Edit the record” 850; “Link to the file” 1160; `submitEdit` 4194; “Revise” 1920; the eight “Your name” forms at 1164, 1232, 1675, 2003, 2294, 2301, 2811, 3671; `write()` 768; locked banner 3972–3977; versions read at 266 and 880; “a record holds a link” 13–16.

**Reference implementation.** This folder includes `library-mock.tsx`, the exact saved canvas source for the approved mock, and, if present, `library-mock.html`, a standalone file that can be opened in a browser to click through the mock. The canvas itself uses `grok/canvas` components; the live site should follow the behavior and look, not that module system. Do not copy mock-only behavior listed above.

## Files in this package

- `library-mock-spec.md` — this handoff note, including the Replace engineering (COBIx’s 2 December 2026 Replace note, items 1–9). The original note is at `/workspace/cobix/notes/20261202-library-replace-version.md`.
- `library-mock.tsx` — the full approved canvas source, exactly as saved.
- `library-mock.html` — a standalone, clickable copy of the mock for a browser, if included. Comparison screenshots from the canvas are not packed as image files; placeholders appear in their place.
