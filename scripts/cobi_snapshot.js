#!/usr/bin/env node
// COBI snapshot: open a COBI view in a headless browser, walk it through named steps, and save each step as a
// full-page picture and a static copy of the page, so a mock can start from the real view (Sam, 2026-12-13:
// "is there a way for you to publish (or just show) a current cobi view ... so we can work on mock changes to it?").
//
// Two modes:
//   --fixtures DIR  (a cloud session) COBI's own code runs from this checkout; every Supabase request is answered
//                   from DIR/<table>.json, rows a session read live through the Supabase connector with the SQL in
//                   scripts/cobi_snapshot_views.json. Nothing is written anywhere: a write returns an empty 200.
//   --live          (Sam's computer) the deployed site with real Supabase; the team phrase comes from the
//                   COBI_TEAM_PASS environment variable and is never written to disk or to the output.
//
// The output holds team-only records: it goes to .cobi-snapshot/ (gitignored) and is never committed.
//
//   node scripts/cobi_snapshot.js --view library --fixtures .cobi-snapshot/fixtures/library
//   node scripts/cobi_snapshot.js --view library --live
//
// Flags: --view NAME (a key in cobi_snapshot_views.json) · --out DIR (default .cobi-snapshot/<view>) ·
// --width PX (1440) · --steps a,b (only these step names) · --no-html (pictures only).
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://cpl-initiative.github.io/cpl-project-tracker/";
const SUPA = "https://hvuwhnbuahrtptokpqfh.supabase.co";

function args(argv) {
  const a = { width: 1440, html: true };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--live") a.live = true;
    else if (k === "--no-html") a.html = false;
    else if (k.startsWith("--")) a[k.slice(2)] = argv[++i];
  }
  a.width = Number(a.width) || 1440;
  return a;
}

// Fixture rows may carry a shortened long text: {"text": "<first part>", "text_len": 37077} reads back as a text of
// that length, so the page's counts ("pasted text, 37,077 characters") match the record without the whole text.
function expandLens(v) {
  if (Array.isArray(v)) return v.map(expandLens);
  if (v && typeof v === "object") {
    const o = {};
    for (const k of Object.keys(v)) o[k] = expandLens(v[k]);
    for (const k of Object.keys(o)) {
      const m = /^(.*)_len$/.exec(k);
      if (m && typeof o[m[1]] === "string" && typeof o[k] === "number" && o[m[1]].length < o[k]) {
        o[m[1]] = o[m[1]] + " ".repeat(o[k] - o[m[1]].length);
        delete o[k];
      }
    }
    return o;
  }
  return v;
}

// A small PostgREST reader: eq, neq, is, in, not.is, order and limit, enough for COBI's reads. Anything else is
// ignored, so a view sees more rows than it asked for, never fewer.
function applyQuery(rows, url) {
  const q = new URL(url).searchParams;
  let out = rows.slice();
  for (const [k, raw] of q.entries()) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    const neg = raw.startsWith("not.");
    const v = neg ? raw.slice(4) : raw;
    const dot = v.indexOf(".");
    const op = v.slice(0, dot), arg = v.slice(dot + 1);
    const test = (r) => {
      const x = r[k];
      if (op === "eq") return String(x) === arg;
      if (op === "neq") return String(x) !== arg;
      if (op === "is") return arg === "null" ? x == null : String(x) === arg;
      if (op === "in") return arg.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(x));
      return true;
    };
    out = out.filter((r) => (neg ? !test(r) : test(r)));
  }
  const order = q.get("order");
  if (order) {
    const keys = order.split(",").map((s) => s.split("."));
    out.sort((a, b) => {
      for (const [col, dir] of keys) {
        const x = a[col], y = b[col];
        if (x === y) continue;
        if (x == null) return 1;
        if (y == null) return -1;
        const c = x < y ? -1 : 1;
        return dir === "desc" ? -c : c;
      }
      return 0;
    });
  }
  const off = Number(q.get("offset") || 0), lim = q.get("limit");
  return out.slice(off, lim ? off + Number(lim) : undefined);
}

function loadFixture(dir, name, seen) {
  const f = path.join(dir, name + ".json");
  if (!fs.existsSync(f)) { seen.missing.add(name); return null; }
  seen.used.add(name);
  return expandLens(JSON.parse(fs.readFileSync(f, "utf8")));
}

async function wireFixtures(page, dir, seen) {
  // The site's own files come from this checkout, so a snapshot shows the branch being worked on.
  await page.route(SITE + "**", async (route) => {
    const u = new URL(route.request().url());
    let rel = decodeURIComponent(u.pathname.replace("/cpl-project-tracker/", "")) || "index.html";
    if (rel.endsWith("/")) rel += "index.html";
    const f = path.join(ROOT, rel);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ path: f });
  });
  await page.route(SUPA + "/**", async (route) => {
    const req = route.request(), url = req.url(), m = req.method();
    const json = (body, headers) => route.fulfill({ status: 200, contentType: "application/json", headers: Object.assign({ "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" }, headers || {}), body: JSON.stringify(body) });
    if (m === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    const rest = /\/rest\/v1\/(rpc\/)?([A-Za-z0-9_]+)/.exec(url);
    if (rest && !rest[1] && m === "GET") {
      const rows = loadFixture(dir, rest[2], seen) || [];
      const got = applyQuery(Array.isArray(rows) ? rows : [rows], url);
      const one = /vnd\.pgrst\.object/.test(req.headers()["accept"] || "");
      return json(one ? got[0] || null : got, { "content-range": "0-" + Math.max(got.length - 1, 0) + "/" + got.length });
    }
    if (rest && rest[1]) {
      const r = loadFixture(dir, "rpc_" + rest[2], seen);
      return json(r == null ? [] : r);
    }
    seen.writes.push(m + " " + url.replace(SUPA, "").slice(0, 120));
    return json(m === "GET" ? [] : {});
  });
  // Every other host (photos, fonts, Wikimedia) is left out: the sandbox cannot reach most of them, and a snapshot
  // must not wait on them.
  await page.route(/^https?:\/\//, (route) => {
    const u = route.request().url();
    if (u.startsWith(SITE) || u.startsWith(SUPA)) return route.fallback();
    return route.abort();
  });
}

// One step: an action list run in order. Actions: {click: "text"} (a button, link or summary by its words),
// {open: "selector"} (sets a <details> open), {fill: ["selector", "value"]}, {wait: ms}, {scroll: "selector"},
// {eval: "js"} (a mock-only state change, such as a progress bar mid-draft; named in the step's note).
async function runStep(page, step) {
  for (const a of step.actions || []) {
    if (a.click) {
      const loc = page.locator("button, a, summary, label", { hasText: a.click }).first();
      await loc.click({ timeout: 8000 });
    } else if (a.open) {
      await page.evaluate((s) => document.querySelectorAll(s).forEach((d) => { d.open = true; }), a.open);
    } else if (a.fill) {
      await page.fill(a.fill[0], a.fill[1]);
    } else if (a.scroll) {
      await page.locator(a.scroll).first().scrollIntoViewIfNeeded();
    } else if (a.eval) {
      await page.evaluate(a.eval);
    }
    await page.waitForTimeout(a.wait || 400);
  }
}

// A static copy: every stylesheet inlined, every script removed, form values kept, the page's own images inlined
// when small. It reads like the page and does nothing, which is what a mock starts from.
async function staticHtml(page, strip, extraCss) {
  return page.evaluate(async ([strip, extraCss]) => {
    const css = [];
    for (const s of Array.from(document.styleSheets)) {
      try { css.push(Array.from(s.cssRules).map((r) => r.cssText).join("\n")); } catch (e) { /* cross-origin sheet */ }
    }
    document.querySelectorAll("input, textarea, select").forEach((el) => {
      if (el.tagName === "SELECT") Array.from(el.options).forEach((o) => { if (o.selected) o.setAttribute("selected", ""); else o.removeAttribute("selected"); });
      else if (el.type === "checkbox" || el.type === "radio") { if (el.checked) el.setAttribute("checked", ""); else el.removeAttribute("checked"); }
      else if (el.tagName === "TEXTAREA") el.textContent = el.value;
      else el.setAttribute("value", el.value);
    });
    const imgs = Array.from(document.images);
    for (const im of imgs) {
      if (!im.complete || !im.naturalWidth || im.naturalWidth * im.naturalHeight > 1200 * 900) { im.removeAttribute("src"); im.removeAttribute("srcset"); continue; }
      try {
        const c = document.createElement("canvas");
        c.width = im.naturalWidth; c.height = im.naturalHeight;
        c.getContext("2d").drawImage(im, 0, 0);
        im.src = c.toDataURL("image/jpeg", 0.8); im.removeAttribute("srcset");
      } catch (e) { im.removeAttribute("src"); }
    }
    const doc = document.documentElement.cloneNode(true);
    doc.querySelectorAll("script, link[rel=stylesheet], style, iframe, link[rel=preload], link[rel=modulepreload]").forEach((n) => n.remove());
    strip.forEach((sel) => doc.querySelectorAll(sel).forEach((n) => n.remove()));
    const st = document.createElement("style");
    st.textContent = css.join("\n") + "\nhtml,body{height:auto!important;min-height:0!important}\n" + extraCss;
    doc.querySelector("head").appendChild(st);
    return "<!DOCTYPE html>\n" + doc.outerHTML;
  }, [strip, extraCss]);
}

async function main() {
  const a = args(process.argv);
  const views = JSON.parse(fs.readFileSync(path.join(__dirname, "cobi_snapshot_views.json"), "utf8"));
  const v = views[a.view];
  if (!v) throw new Error("No view " + a.view + " in cobi_snapshot_views.json; known: " + Object.keys(views).filter((k) => !k.startsWith("_")).join(", "));
  if (!a.live && !a.fixtures) throw new Error("Give --fixtures DIR (a cloud session) or --live (with COBI_TEAM_PASS set).");
  if (a.live && !process.env.COBI_TEAM_PASS) throw new Error("--live needs the team phrase in COBI_TEAM_PASS.");
  const out = path.resolve(a.out || path.join(ROOT, ".cobi-snapshot", a.view));
  fs.mkdirSync(out, { recursive: true });

  let chromium;
  try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = require(path.join(require("child_process").execSync("npm root -g").toString().trim(), "playwright"))); }
  // COBI_CHROME names a browser to use where the installed Playwright has none of its own (a cloud container).
  const browser = await chromium.launch(process.env.COBI_CHROME ? { executablePath: process.env.COBI_CHROME } : {});
  const ctx = await browser.newContext({ viewport: { width: a.width, height: 900 }, deviceScaleFactor: 1 });
  const phrase = a.live ? process.env.COBI_TEAM_PASS : "snapshot-only-not-a-phrase";
  await ctx.addInitScript(([p, by]) => {
    try { localStorage.setItem("cpl_team_pass", p); localStorage.setItem("cpl_library_author", by); } catch (e) { /* storage off */ }
  }, [phrase, v.author || "Sam"]);
  const page = await ctx.newPage();
  const seen = { used: new Set(), missing: new Set(), writes: [] };
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e).slice(0, 200)));
  if (!a.live) await wireFixtures(page, path.resolve(a.fixtures), seen);

  await page.goto(SITE + "index.html" + v.hash, { waitUntil: "load", timeout: 120000 });
  if (v.ready) await page.waitForSelector(v.ready, { timeout: 60000 });
  await page.waitForTimeout(v.settle || 2500);

  const only = a.steps ? a.steps.split(",") : null;
  const made = [];
  for (const step of v.steps || [{ name: "start" }]) {
    if (only && !only.includes(step.name)) continue;
    try { await runStep(page, step); } catch (e) { errors.push(step.name + ": " + String(e.message).split("\n")[0]); }
    const base = path.join(out, step.name);
    // A view with "shot" pictures that element alone (COBI's side menu is sticky, so a full-page picture repeats it
    // mid-page); without it, the whole page.
    if (v.shot) await page.locator(v.shot).first().screenshot({ path: base + ".png" });
    else await page.screenshot({ path: base + ".png", fullPage: true });
    if (a.html) {
      // The copy is taken on a fresh evaluation each step; staticHtml changes form attributes only, not the view.
      fs.writeFileSync(base + ".html", await staticHtml(page, v.strip || [], v.static_css || ""));
    }
    made.push(step.name + (step.note ? " (" + step.note + ")" : ""));
  }
  await browser.close();

  const report = [
    "view: " + a.view + " (" + (a.live ? "live" : "fixtures " + a.fixtures) + ")",
    "steps: " + made.join("; "),
    "out: " + out,
    a.live ? "" : "fixtures used: " + [...seen.used].sort().join(", "),
    a.live ? "" : "no fixture (answered empty): " + ([...seen.missing].sort().join(", ") || "none"),
    a.live ? "" : "writes answered without sending: " + (seen.writes.length ? seen.writes.join(" | ") : "none"),
    "page errors: " + (errors.length ? errors.join(" | ") : "none"),
  ].filter(Boolean).join("\n");
  fs.writeFileSync(path.join(out, "report.txt"), report + "\n");
  console.log(report);
}

module.exports = { applyQuery, expandLens };
if (require.main === module) main().catch((e) => { console.error(String(e.stack || e)); process.exit(1); });
