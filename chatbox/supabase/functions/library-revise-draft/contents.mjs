// contents.mjs: the contents list a long Library page carries at its top (Sam, Open Asks Sheet 201 card 2, 2026-12-12).
//
// A piece whose words must stay as written and whose text runs past SIERRA_MAX keeps every word: Sierra reads it a
// part at a time at its own h2 and h3 headings (cpl-chat's libraryParts), and the page opens with a list that links
// each heading, so a screen reader can move through it. This step adds the list and gives each heading an id; it
// changes no word of the piece, and Sierra skips the list (her reading text drops every <nav>). A page within the
// budget, or with fewer than two headings, comes back as it was. The card's check (library.js checkDoc) asks for the
// same list. Plain JavaScript with no imports, so Deno (the edge function) and Node (the test) both load it.

import { decodeText, readingText, SIERRA_MAX } from "./sierra_text.mjs";

const CONTENTS_RE = /<nav\b[^>]*\bclass="cpl-contents"[\s\S]*?<\/nav>\s*/i;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// A heading's words as plain text: every character reference read back before esc writes the link, so "counselor&#x27;s"
// shows as counselor's (a draft on 2026-12-13 showed "The counselor&#x27;s goal": only &nbsp; and &amp; were read back,
// and esc escaped the rest a second time).
const words = (inner) => decodeText(String(inner || "").replace(/<[^>]+>/g, " ")).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const slug = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";

export function withContents(html) {
  let page = String(html || "").replace(CONTENTS_RE, "");
  if (readingText(page).length <= SIERRA_MAX) return String(html || "");
  // Headings inside the page's <main> when it has one, outside any nav or the public header.
  const mainAt = page.search(/<main\b/i);
  const from = mainAt >= 0 ? mainAt : 0;
  const mainEnd = mainAt >= 0 ? page.indexOf("</main>", mainAt) : -1;
  const to = mainEnd >= 0 ? mainEnd : page.length;
  const used = new Set();
  for (const m of page.matchAll(/\bid="([^"]+)"/g)) used.add(m[1]);
  const list = [];
  const region = page.slice(from, to).replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (all, lvl, attrs, inner) => {
    const text = words(inner);
    if (!text) return all;
    let id = (/\bid="([^"]+)"/.exec(attrs) || [])[1];
    if (!id) {
      const base = slug(text);
      id = base;
      for (let n = 2; used.has(id); n++) id = base + "-" + n;
      used.add(id);
      attrs = attrs + ' id="' + id + '"';
    }
    list.push({ level: Number(lvl), id, text });
    return "<h" + lvl + attrs + ">" + inner + "</h" + lvl + ">";
  });
  if (list.length < 2) return String(html || "");
  const nav = '<nav class="cpl-contents" aria-labelledby="cpl-contents-h"><h2 id="cpl-contents-h">Contents</h2><ol>' +
    list.map((h) => '<li' + (h.level === 3 ? ' class="cpl-contents-sub" style="margin-left:1.5em"' : "") + '><a href="#' + esc(h.id) + '">' + esc(h.text) + "</a></li>").join("") +
    "</ol></nav>\n";
  // At the top of the piece: after its h1 when the h1 sits in <main>, else at the start of <main>.
  // A page in the starter's pattern carries its h1 in the hero, whose type is large: there the list opens the body
  // div, in the body's font, rather than sitting inside the hero.
  const h1 = /<\/h1>\s*/i.exec(region);
  const heroAt = region.search(/<div class="hero"/i), bodyDiv = /<div class="body">\s*/i.exec(region);
  let body;
  if (h1 && heroAt >= 0 && heroAt < h1.index && bodyDiv && bodyDiv.index > h1.index)
    body = region.slice(0, bodyDiv.index + bodyDiv[0].length) + nav + region.slice(bodyDiv.index + bodyDiv[0].length);
  else if (h1) body = region.slice(0, h1.index + h1[0].length) + nav + region.slice(h1.index + h1[0].length);
  else {
    const open = mainAt >= 0 ? /^<main\b[^>]*>\s*/i.exec(region) : null;
    const at = open ? open[0].length : 0;
    body = region.slice(0, at) + nav + region.slice(at);
  }
  return page.slice(0, from) + body + page.slice(to);
}
