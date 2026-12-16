#!/usr/bin/env node
// The stories on the MAP website's CPL Success Stories page that the story manager does not hold yet.
//
// Sam, 2026-12-16: "we also have some new stories on the map website that aren't in the list yet. is there already an
// easy way to bring those in? kristen will be managing this page and will begin loading any new stories to the manager
// before anywhere else, so this will be resolved soon, but in the meantime..."
//
// The page (https://map.rccd.edu/cplstories/, WordPress page 5693) keeps its cards in a `var students = [...]` list
// inside a base64 raw-HTML block. This tool reads that list, compares names with the manager's, and prints the stories
// the manager lacks, each as a Draft row for cpl_stories. It writes nothing: a session runs the INSERT through the
// Supabase tools (INSERT only, ON CONFLICT DO NOTHING, a receipt under kb/receipts/stories_web/).
//
//   curl -s https://map.rccd.edu/wp-json/wp/v2/pages/5693 > page.json
//   node scripts/stories_from_map_website.js page.json have.json [--sql --cohort stories-web-sNNN@bot --date "Dec 16, 2026"]
//
// have.json: [{"k": story_key, "n": display_name, "w": web name or null}, ...] from
//   select jsonb_agg(jsonb_build_object('k',story_key,'n',display_name,'w',web->>'name')) from cpl_stories;
"use strict";
const fs = require("fs");

const FRAME0 = { dx: 50, dy: 35, py: 35, zoom: 100, sigX: 5, sigY: 4, sharpen: 0 };

function unescapeHtml(s) {
  return String(s).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
// Every [vc_raw_html] block of a page's rendered content, decoded (base64, then percent-encoding).
function decodeBlocks(rendered) {
  const out = [], re = /\[vc_raw_html[^\]]*\]([\s\S]*?)\[\/vc_raw_html\]/g;
  let m;
  while ((m = re.exec(unescapeHtml(rendered)))) {
    const b64 = m[1].replace(/<[^>]+>|\s/g, "");
    try { out.push(decodeURIComponent(Buffer.from(b64, "base64").toString("utf8"))); } catch (e) { out.push(""); }
  }
  return out;
}
// The page's story cards. A line of the list that does not parse is returned in `skipped`, never dropped silently.
function students(rendered) {
  const doc = decodeBlocks(rendered).join("\n");
  const m = /var students = \[([\s\S]*?)\n\s*\];/.exec(doc);
  if (!m) return { found: false, rows: [], skipped: [] };
  const rows = [], skipped = [];
  m[1].split("\n").forEach((line) => {
    line = line.trim().replace(/,$/, "");
    if (line.charAt(0) !== "{") return;
    try { const r = JSON.parse(line); if (r && r.name) rows.push(r); else skipped.push(line.slice(0, 80)); } catch (e) { skipped.push(line.slice(0, 80)); }
  });
  return { found: true, rows: rows, skipped: skipped };
}
const fold = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// The website's stories whose name matches no display name and no website-card name in the manager.
function missing(rows, have) {
  const held = new Set();
  (have || []).forEach((h) => { held.add(fold(h.n)); if (h.w) held.add(fold(h.w)); });
  return rows.filter((r) => !held.has(fold(r.name)));
}
// A story key no row holds: the first name, then the first name and last initial, then a number.
function keyFor(name, taken) {
  const parts = fold(name).split(" ").filter(Boolean);
  const tries = [parts[0], parts.slice(0, 2).join("-")];
  for (let i = 2; i < 50; i++) tries.push(parts[0] + "-" + i);
  for (const k of tries) if (k && !taken.has(k)) { taken.add(k); return k; }
  throw new Error("no free key for " + name);
}
// One Draft row per missing story. The card's description is the story; a card with no quote keeps the description on
// the website card, as the seed did. Consent stays Not recorded and nothing is Published.
function draftRows(miss, have, opts) {
  const taken = new Set((have || []).map((h) => h.k));
  let order = (opts && opts.nextOrder) || null;
  return miss.map((r) => {
    const units = /^([0-9]{1,3}(?:\.[0-9]{1,2})?)\s/.exec(r.credits || "");
    const path = String(r.transition || "").replace(/\s+/g, " ").trim();
    const photo = /^https:\/\/[A-Za-z0-9.-]+\//.test(r.photo || "") ? r.photo : null;
    return {
      story_key: keyFor(r.name, taken), display_name: r.name, college: r.college || "", path: path, units: units ? units[1] : null,
      story: r.description || "", full_story: r.description || "", quote: r.quote || "", status: "Draft",
      status_why: "Brought in from the MAP website's CPL Success Stories page on " + ((opts && opts.date) || "an unrecorded date") + ". Not reviewed yet.",
      photo_url: photo, frame: FRAME0,
      web: { name: r.name, path: path, quote: r.quote || r.description || "", college: r.college || "" },
      source: ("web: map.rccd.edu/cplstories" + (opts && opts.modified ? " (page modified " + opts.modified + ")" : "") + (r.creditType ? ", " + r.creditType : "")).slice(0, 300),
      updated_by: (opts && opts.cohort) || "stories-web@bot", show_logo: true, display_order: order ? order++ : null
    };
  });
}
const q = (v) => v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
function insertSql(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const vals = rows.map((r) => "(" + cols.map((c) => r[c] !== null && typeof r[c] === "object" ? q(JSON.stringify(r[c])) + "::jsonb" : q(r[c])).join(",") + ")");
  return "insert into cpl_stories (" + cols.join(",") + ") values\n" + vals.join(",\n") +
    "\non conflict (story_key) do nothing returning story_key, display_name, college, status, display_order, created_at;";
}

module.exports = { decodeBlocks, students, missing, keyFor, draftRows, insertSql };

if (require.main === module) {
  const a = process.argv.slice(2), flag = (f) => { const i = a.indexOf(f); return i < 0 ? null : a[i + 1]; };
  if (a.length < 2) { console.error("usage: stories_from_map_website.js page.json have.json [--sql] [--cohort X] [--date D] [--next-order N]"); process.exit(2); }
  const page = JSON.parse(fs.readFileSync(a[0], "utf8")), have = JSON.parse(fs.readFileSync(a[1], "utf8"));
  const s = students(page.content.rendered);
  if (!s.found) { console.error("The page holds no story list (var students). Its layout changed; nothing was compared."); process.exit(1); }
  const miss = missing(s.rows, have);
  console.log("On the website: " + s.rows.length + ". In the manager: " + have.length + ". On the website and not in the manager: " + miss.length + ".");
  s.skipped.forEach((l) => console.log("Skipped, did not parse: " + l));
  miss.forEach((r) => console.log("  " + r.name + ", " + r.college + ", " + (r.credits || "no unit count")));
  if (a.indexOf("--sql") >= 0 && miss.length) {
    console.log(insertSql(draftRows(miss, have, { cohort: flag("--cohort"), date: flag("--date"), modified: String(page.modified || "").slice(0, 10), nextOrder: +flag("--next-order") || null })));
  }
}
