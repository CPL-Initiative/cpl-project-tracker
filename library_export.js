// library_export.js: a Library web page or draft, exported to Word or to the browser's print window.
//
// SC (a teammate, in Sam's session, 2026-12-15): "i had asked for PDF and Word export buttons, but those don't
// appear." A draft's page admits no button or script, so the controls are COBI's (library.js), and this file does
// the work for them. Loaded on demand, like library_remediate.js.
//
//   CPL_LIBRARY_EXPORT.blocks(doc, base)   the page's reading order as plain blocks (headings, paragraphs, list
//                                          items, tables, pictures). Pure; the Word file is built from it.
//   CPL_LIBRARY_EXPORT.toDocx(html, opts)  a Promise of { blob, name }: a real .docx with Word's own heading
//                                          styles, lists, header rows and picture descriptions, so the file
//                                          keeps the page's structure for a screen reader.
//   CPL_LIBRARY_EXPORT.print(html, opts)   the page in a hidden frame, and the browser's print window on it
//                                          (Save as PDF there). The frame runs no script.
//   CPL_LIBRARY_EXPORT.fileName(title, ext, date)  YYYYMMDD_Title.ext, the team's naming rule.
//
// Works in Node too (tests/library_export.test.js): pass docx, DOMParser and fetch in opts.env.
(function (root) {
  "use strict";

  var SKIP = /^(script|style|nav|noscript|template|button|select|input|textarea|svg|iframe|video|audio|canvas|object|embed|head|link|meta|title|dialog|datalist|progress|meter)$/;
  var INLINE = /^(a|abbr|b|bdi|bdo|br|cite|code|data|dfn|em|i|kbd|label|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr|font|del|ins)$/;
  var MAX_PIC_W = 620;  // 6.5 inches of a letter page at 96 to the inch
  var MAX_PIC_H = 800;

  function tag(n) { return n && n.nodeType === 1 ? String(n.tagName || "").toLowerCase() : ""; }
  function hidden(el) {
    if (el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") return true;
    return /display\s*:\s*none|visibility\s*:\s*hidden/i.test(el.getAttribute("style") || "");
  }
  function absolute(href, base) {
    var h = String(href || "").trim();
    if (!h || h.charAt(0) === "#" || /^javascript:/i.test(h)) return "";
    try { return new URL(h, base || undefined).href; } catch (e) { return /^(https?:|mailto:|tel:)/i.test(h) ? h : ""; }
  }
  function same(a, b) { return !!a.bold === !!b.bold && !!a.italics === !!b.italics && !!a.code === !!b.code && (a.link || "") === (b.link || "") && (a.vert || "") === (b.vert || "") && !a.br && !b.br; }

  // The runs of one paragraph: white space collapsed, the ends trimmed, neighbors of one style joined.
  function tidy(runs) {
    var out = [];
    runs.forEach(function (r) {
      if (r.br) { out.push(r); return; }
      var t = String(r.text || "").replace(/[ \t\r\n\f ]+/g, " ");
      if (!t) return;
      var last = out[out.length - 1];
      if (t.charAt(0) === " " && (!last || last.br || / $/.test(last.text))) t = t.slice(1);
      if (!t) return;
      if (last && same(last, r)) last.text += t;
      else { var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c.text = t; out.push(c); }
    });
    while (out.length && (out[out.length - 1].br || !String(out[out.length - 1].text).trim())) out.pop();
    while (out.length && out[0].br) out.shift();
    if (out.length && !out[out.length - 1].br) out[out.length - 1].text = out[out.length - 1].text.replace(/ +$/, "");
    return out.filter(function (r) { return r.br || r.text; });
  }

  // The page's reading order as blocks. A list item's first paragraph carries the list; a picture with an empty
  // description is decoration and is left out.
  function blocks(doc, base) {
    var out = [];
    var body = doc && (doc.querySelector("main") || doc.body || doc.documentElement);
    if (!body) return out;
    function para(runs, ctx, extra) {
      var t = tidy(runs);
      if (!t.length) return null;
      var b = { type: "p", runs: t };
      if (ctx.list && !ctx.list.used) { b.list = { ordered: ctx.list.ordered, level: ctx.list.level, n: ctx.list.n, of: ctx.list.id }; ctx.list.used = true; }
      else if (ctx.list) b.indent = ctx.list.level + 1;
      if (ctx.quote) b.quote = true;
      if (extra) Object.keys(extra).forEach(function (k) { b[k] = extra[k]; });
      ctx.out.push(b);
      return b;
    }
    function picture(el, ctx) {
      var alt = el.getAttribute("alt"), src = el.getAttribute("src") || "";
      if (!src || alt === "" || el.getAttribute("role") === "presentation") return;
      ctx.out.push({ type: "img", src: /^data:/i.test(src) ? src : absolute(src, base) || src, alt: String(alt || "").trim(),
        width: parseInt(el.getAttribute("width"), 10) || 0, height: parseInt(el.getAttribute("height"), 10) || 0 });
    }
    // Inline content into runs; a picture inside a sentence ends the paragraph so far and stands on its own.
    function inline(node, st, runs, ctx, flush) {
      if (node.nodeType === 3) { runs.push({ text: node.nodeValue, bold: st.bold, italics: st.italics, code: st.code, link: st.link, vert: st.vert }); return; }
      var t = tag(node);
      if (!t || SKIP.test(t) || hidden(node)) return;
      if (t === "br") { runs.push({ br: true }); return; }
      if (t === "img") { flush(); picture(node, ctx); return; }
      var s = { bold: st.bold || t === "b" || t === "strong", italics: st.italics || t === "i" || t === "em" || t === "cite" || t === "dfn" || t === "var",
        code: st.code || t === "code" || t === "kbd" || t === "samp", link: st.link, vert: t === "sup" ? "super" : t === "sub" ? "sub" : st.vert };
      if (t === "a") s.link = absolute(node.getAttribute("href"), base) || st.link;
      Array.prototype.forEach.call(node.childNodes, function (c) { inline(c, s, runs, ctx, flush); });
    }
    function table(el, ctx) {
      var rows = [];
      Array.prototype.forEach.call(el.querySelectorAll("tr"), function (tr) {
        var owner = tr.parentNode; while (owner && tag(owner) !== "table") owner = owner.parentNode;
        if (owner !== el) return;
        var cells = [];
        Array.prototype.forEach.call(tr.children, function (c) {
          var ct = tag(c);
          if (ct !== "td" && ct !== "th") return;
          var inner = [];
          walk(c, { out: inner, list: null, quote: false, cell: true });
          cells.push({ header: ct === "th", span: Math.max(1, parseInt(c.getAttribute("colspan"), 10) || 1), blocks: inner });
        });
        if (cells.length) rows.push({ header: tag(tr.parentNode) === "thead" || cells.every(function (c) { return c.header; }), cells: cells });
      });
      var cap = el.querySelector("caption");
      if (cap) { var cr = []; inline(cap, { bold: true }, cr, ctx, function () {}); para(cr, ctx); }
      if (rows.length) ctx.out.push({ type: "table", rows: rows });
    }
    function walk(el, ctx) {
      var runs = [];
      function flush() { if (runs.length) { para(runs, ctx); runs = []; } }
      Array.prototype.forEach.call(el.childNodes, function (n) {
        if (n.nodeType === 3) { runs.push({ text: n.nodeValue }); return; }
        var t = tag(n);
        if (!t || SKIP.test(t) || hidden(n)) return;
        if (INLINE.test(t) || t === "img") {
          // A figure and its label set as two boxes side by side in the markup (<b>12</b><span>colleges</span>) read
          // as two lines on the page, so they take a line break here; running prose has a space or words between.
          var prev = n.previousSibling, pt = tag(prev);
          if (runs.length && pt && INLINE.test(pt) && !/^(sup|sub|br|wbr)$/.test(pt) && !/^(sup|sub|br|wbr|img)$/.test(t) && String(n.textContent || "").trim()) runs.push({ br: true });
          inline(n, {}, runs, ctx, flush); return;
        }
        flush();
        var m = /^h([1-6])$/.exec(t);
        if (m) {
          var hr = []; inline(n, {}, hr, ctx, function () {});
          hr = tidy(hr.filter(function (r) { return !r.br; }));
          if (hr.length) ctx.out.push(ctx.cell ? { type: "p", runs: hr.map(function (r) { r.bold = true; return r; }) } : { type: "h", level: +m[1], runs: hr });
        } else if (t === "ul" || t === "ol" || t === "menu") {
          var level = ctx.list ? ctx.list.level + 1 : 0, k = 0;
          Array.prototype.forEach.call(n.children, function (li) {
            if (tag(li) !== "li" || hidden(li)) return;
            walk(li, { out: ctx.out, quote: ctx.quote, cell: ctx.cell, list: { ordered: t === "ol", level: Math.min(level, 3), n: ++k, used: false, id: n } });
          });
        } else if (t === "table") {
          if (ctx.cell) walk(n, ctx); else table(n, ctx);
        } else if (t === "blockquote") {
          walk(n, { out: ctx.out, list: ctx.list, cell: ctx.cell, quote: true });
        } else if (t === "dt" || t === "summary" || t === "figcaption" || t === "legend") {
          var dr = []; inline(n, t === "figcaption" ? { italics: true } : { bold: true }, dr, ctx, function () { if (dr.length) { para(dr, ctx); dr = []; } });
          para(dr, ctx);
        } else if (t === "pre") {
          String(n.textContent || "").split(/\r?\n/).forEach(function (line) { if (line.trim()) ctx.out.push({ type: "p", runs: [{ text: line, code: true }] }); });
        } else if (t === "hr") { /* a rule carries no words */ }
        else walk(n, ctx);
      });
      flush();
    }
    walk(body, { out: out, list: null, quote: false });
    // Each ordered list numbers from 1: the items of one list share an instance, in a table's cells too.
    var lists = [];
    (function number(bs) {
      bs.forEach(function (b) {
        if (b.type === "table") { b.rows.forEach(function (r) { r.cells.forEach(function (c) { number(c.blocks); }); }); return; }
        if (!b.list) return;
        if (b.list.ordered) { var i = lists.indexOf(b.list.of); if (i < 0) { lists.push(b.list.of); i = lists.length - 1; } b.list.instance = i + 1; }
        delete b.list.of;
      });
    })(out);
    return out;
  }

  // A picture's size from its own bytes (PNG, GIF, JPEG), so the file needs no canvas and no second load.
  function measure(bytes) {
    var b = bytes, n = b.length;
    if (n > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
      return { type: "png", width: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, height: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0 };
    if (n > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { type: "gif", width: b[6] | b[7] << 8, height: b[8] | b[9] << 8 };
    if (n > 4 && b[0] === 0xff && b[1] === 0xd8) {
      var i = 2;
      while (i + 9 < n) {
        if (b[i] !== 0xff) { i++; continue; }
        var mk = b[i + 1];
        if (mk === 0xff) { i++; continue; }
        if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { type: "jpg", height: b[i + 5] << 8 | b[i + 6], width: b[i + 7] << 8 | b[i + 8] };
        if (mk === 0xd8 || (mk >= 0xd0 && mk <= 0xd7) || mk === 0x01) { i += 2; continue; }
        i += 2 + (b[i + 2] << 8 | b[i + 3]);
      }
    }
    return null;
  }
  function fromBase64(s, env) {
    if (env.atob) { var bin = env.atob(s), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
    return new Uint8Array(Buffer.from(s, "base64"));
  }
  function readPicture(b, env) {
    var m = /^data:([^;,]+)?(;base64)?,(.*)$/i.exec(b.src);
    var got = m ? Promise.resolve(m[2] ? fromBase64(m[3].replace(/\s+/g, ""), env) : null)
      : env.fetch ? env.fetch(b.src).then(function (res) { return res.ok ? res.arrayBuffer() : null; }).then(function (ab) { return ab ? new Uint8Array(ab) : null; }) : Promise.resolve(null);
    // Word holds PNG, JPEG and GIF. Any other picture the browser can show (the Library's pages keep theirs as
    // WebP) is redrawn as a PNG first, in the browser.
    return got.then(function (bytes) {
      if (bytes && !measure(bytes) && env.toPng) return env.toPng(bytes).then(function (png) { return png || bytes; }, function () { return bytes; });
      return bytes;
    }).then(function (bytes) {
      var size = bytes && measure(bytes);
      if (!size || !size.width || !size.height) return null;
      var w = b.width || size.width, h = b.width && b.height ? b.height : Math.round(size.height * (w / size.width));
      var k = Math.min(1, MAX_PIC_W / w, MAX_PIC_H / h);
      return { data: bytes, type: size.type, width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
    }, function () { return null; });
  }

  // In a browser: the picture drawn on a canvas and read back as a PNG. The bytes come from this site's own pages
  // or from the draft itself, so the canvas is never tainted.
  function browserToPng(bytes) {
    if (typeof root.createImageBitmap !== "function" || !root.document) return Promise.resolve(null);
    return root.createImageBitmap(new root.Blob([bytes])).then(function (bmp) {
      var k = Math.min(1, (MAX_PIC_W * 2) / bmp.width), c = root.document.createElement("canvas");
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(function (b) { if (!b) { ok(null); return; } b.arrayBuffer().then(function (ab) { ok(new Uint8Array(ab)); }, function () { ok(null); }); }, "image/png"); });
    }, function () { return null; });
  }
  function fileName(title, ext, date) {
    var d = date || new Date(), p = function (x) { return (x < 10 ? "0" : "") + x; };
    var words = String(title || "Library page").normalize ? String(title || "Library page").normalize("NFKD") : String(title || "Library page");
    words = words.replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80).replace(/_+$/, "");
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "_" + (words || "Library_page") + "." + ext;
  }
  function parse(html, env) {
    var P = env.DOMParser || root.DOMParser;
    return new P().parseFromString(String(html || ""), "text/html");
  }
  function titleOf(doc, fallback) {
    var h = doc.querySelector("h1"), t = (h && h.textContent || (doc.querySelector("title") || {}).textContent || fallback || "").replace(/\s+/g, " ").trim();
    return t || "Library page";
  }

  function toDocx(html, opts) {
    opts = opts || {};
    var env = opts.env || {};
    env = { docx: env.docx || root.docx, DOMParser: env.DOMParser || root.DOMParser, fetch: env.fetch || (root.fetch ? root.fetch.bind(root) : null), atob: env.atob || (root.atob ? root.atob.bind(root) : null), toPng: env.toPng || (root.document ? browserToPng : null) };
    var D = env.docx;
    if (!D) return Promise.reject(new Error("The Word library did not load. Reload and try again."));
    var doc = parse(html, env), list = blocks(doc, opts.base || ""), title = opts.title || titleOf(doc);
    var pics = list.filter(function (b) { return b.type === "img"; });
    list.forEach(function (b) { if (b.type === "table") b.rows.forEach(function (r) { r.cells.forEach(function (c) { c.blocks.forEach(function (x) { if (x.type === "img") pics.push(x); }); }); }); });
    return Promise.all(pics.map(function (b) { return readPicture(b, env).then(function (p) { b.pic = p; }); })).then(function () {
      function run(r) {
        if (r.br) return new D.TextRun({ break: 1 });
        var o = { text: r.text, bold: !!r.bold, italics: !!r.italics };
        if (r.code) o.font = "Consolas";
        if (r.vert === "super") o.superScript = true;
        if (r.vert === "sub") o.subScript = true;
        return o;
      }
      // Neighboring runs of one link become one hyperlink, so a screen reader reads one link.
      function children(runs) {
        var kids = [], i = 0;
        while (i < runs.length) {
          var r = runs[i];
          if (r.link && !r.br) {
            var group = [];
            while (i < runs.length && runs[i].link === r.link && !runs[i].br) { var o = run(runs[i]); o.style = "Hyperlink"; group.push(new D.TextRun(o)); i++; }
            kids.push(new D.ExternalHyperlink({ link: r.link, children: group }));
          } else { var x = run(r); kids.push(x instanceof D.TextRun ? x : new D.TextRun(x)); i++; }
        }
        return kids;
      }
      function picPara(b) {
        if (!b.pic) return b.alt ? new D.Paragraph({ children: [new D.TextRun({ text: "[Picture: " + b.alt + "]", italics: true })] }) : null;
        return new D.Paragraph({ children: [new D.ImageRun({ type: b.pic.type, data: b.pic.data, transformation: { width: b.pic.width, height: b.pic.height },
          altText: { title: b.alt.slice(0, 80), description: b.alt, name: b.alt.slice(0, 80) } })] });
      }
      function paragraph(b) {
        var o = { children: children(b.runs), spacing: { after: 120 } };
        if (b.list && b.list.ordered) o.numbering = { reference: "cpl-ol", level: b.list.level, instance: b.list.instance };
        else if (b.list) o.bullet = { level: b.list.level };
        else if (b.indent) o.indent = { left: 720 * b.indent };
        if (b.quote && !b.list) o.indent = { left: 720 * ((b.indent || 0) + 1) };
        return new D.Paragraph(o);
      }
      var HEAD = [D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3, D.HeadingLevel.HEADING_4, D.HeadingLevel.HEADING_5, D.HeadingLevel.HEADING_6];
      function build(b) {
        if (b.type === "h") return new D.Paragraph({ heading: HEAD[b.level - 1], children: children(b.runs) });
        if (b.type === "img") return picPara(b);
        if (b.type === "table") {
          var cols = b.rows.reduce(function (m, r) { return Math.max(m, r.cells.reduce(function (s, c) { return s + c.span; }, 0)); }, 1);
          return new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.rows.map(function (r) {
            var used = r.cells.reduce(function (s, c) { return s + c.span; }, 0), cells = r.cells.slice();
            if (used < cols) cells.push({ header: false, span: cols - used, blocks: [] });
            return new D.TableRow({ tableHeader: !!r.header, children: cells.map(function (c) {
              var inner = c.blocks.map(function (x) { if (c.header && x.type === "p") x.runs.forEach(function (rr) { rr.bold = true; }); return build(x); }).filter(Boolean);
              return new D.TableCell({ columnSpan: c.span > 1 ? c.span : undefined, children: inner.length ? inner : [new D.Paragraph({ children: [] })] });
            }) });
          }) });
        }
        return paragraph(b);
      }
      var kids = list.map(build).filter(Boolean);
      if (!kids.length) kids = [new D.Paragraph({ children: [new D.TextRun("This page has no words to export.")] })];
      var levels = [0, 1, 2, 3].map(function (l) {
        return { level: l, format: [D.LevelFormat.DECIMAL, D.LevelFormat.LOWER_LETTER, D.LevelFormat.LOWER_ROMAN, D.LevelFormat.DECIMAL][l], text: "%" + (l + 1) + ".",
          alignment: D.AlignmentType.START, style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } };
      });
      var file = new D.Document({ title: title, creator: opts.creator || "CPL Initiative, California Community Colleges Chancellor's Office",
        description: opts.description || "Exported from the CPL Library.",
        styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
        numbering: { config: [{ reference: "cpl-ol", levels: levels }] },
        sections: [{ children: kids }] });
      return (opts.buffer ? D.Packer.toBuffer(file) : D.Packer.toBlob(file)).then(function (out) {
        return { blob: out, name: fileName(title, "docx", opts.date), title: title, blocks: list.length, pictures: pics.filter(function (p) { return p.pic; }).length, picturesLeftOut: pics.filter(function (p) { return !p.pic; }).length };
      });
    });
  }

  // The page as the print window reads it: no script, links and pictures resolved from its own folder, and a title
  // the browser offers as the PDF's file name.
  function printable(html, opts) {
    opts = opts || {};
    var page = String(html || "").replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/<script\b[^>]*>/gi, "")
      .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>/gi, "");  // a printed page never sends its frame elsewhere
    var name = String(opts.name || "").replace(/\.pdf$/i, "").replace(/[<>&"]/g, "");
    var head = (opts.base ? '<base href="' + String(opts.base).replace(/"/g, "&quot;") + '">' : "") +
      "<style>@media print{nav,.skip-link,[data-noprint]{display:none!important}body{background:#fff!important}}</style>";
    if (name) page = page.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, "");
    head += name ? "<title>" + name + "</title>" : "";
    return /<head[^>]*>/i.test(page) ? page.replace(/<head[^>]*>/i, function (h) { return h + head; }) : head + page;
  }
  // The frame allows same-origin so this page can call its print(), and allows no script, so nothing in the page
  // runs and nothing in it can read this page or its storage.
  function print(html, opts) {
    opts = opts || {};
    var doc = opts.document || root.document, win = opts.window || root;
    return new Promise(function (ok, no) {
      var old = doc.getElementById("cpl-library-print");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var f = doc.createElement("iframe");
      f.id = "cpl-library-print";
      f.setAttribute("sandbox", "allow-same-origin allow-modals");
      f.setAttribute("aria-hidden", "true");
      f.setAttribute("tabindex", "-1");
      f.title = "The page being printed";
      f.style.cssText = "position:fixed;right:0;bottom:0;width:816px;height:10px;border:0;opacity:0;pointer-events:none;";
      var was = doc.title, name = String(opts.name || "").replace(/\.pdf$/i, ""), done = false;
      function finish() { if (done) return; done = true; if (name) doc.title = was; setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1000); }
      f.onload = function () {
        var w = f.contentWindow, d = f.contentDocument;
        if (!w || !d) { finish(); no(new Error("The print window could not read the page.")); return; }
        var imgs = Array.prototype.slice.call(d.images || []);
        var waits = imgs.filter(function (i) { return !i.complete; }).map(function (i) { return new Promise(function (r) { i.addEventListener("load", r); i.addEventListener("error", r); }); });
        var fonts = d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve();
        Promise.race([Promise.all(waits.concat([fonts])), new Promise(function (r) { setTimeout(r, 4000); })]).then(function () {
          try {
            if (name) doc.title = name;  // the browser offers the title as the PDF's file name
            w.addEventListener("afterprint", finish);
            w.focus();
            w.print();
            setTimeout(finish, 60000);
            ok({ name: name ? name + ".pdf" : "" });
          } catch (e) { finish(); no(new Error("The browser did not open its print window. Use its Print command on the page instead.")); }
        });
      };
      f.srcdoc = printable(html, opts);
      doc.body.appendChild(f);
    });
  }

  var api = { blocks: blocks, toDocx: toDocx, print: print, printable: printable, fileName: fileName, measure: measure, titleOf: titleOf, _tidy: tidy };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.CPL_LIBRARY_EXPORT = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
