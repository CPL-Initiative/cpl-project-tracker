/* CPL_COMMONS_SAVE: the one writer for #commons/lists (Commons views retirement plan, section 3a, step P0.2).
 *
 * Every tab of the lists view saves through this file. A tab declares an adapter, a plain object whose methods
 * return row shapes and never fetch; this file sends them. The rules it keeps:
 *
 *   - Signed in or nothing. A save needs a fresh magic-link session (CPL_SESSION). Signed out, or holding only the
 *     team phrase, it sends nothing and answers { ok: false, reason: "signed_out" | "phrase_only" }; the sidebar
 *     then shows SIGN_IN_TEXT with the sign-in control. kb_curation's RLS refuses a phrase-only write anyway
 *     (kb/supabase_curation_setup.sql), so sending one would only look like a save.
 *   - A save counts only when the server hands the row back. Every write asks return=representation, and an empty
 *     answer is a refusal (RLS refuses silently under return=minimal; CCRR learned this first).
 *   - Batches of 200 rows, the fileRows precedent.
 *   - Take back deletes only the signed-in reviewer's own rows (reviewer_email=eq.<self>): the delete policy lets
 *     any allowed reviewer delete any row, so the filter is what keeps one person from removing another's save.
 *   - Read-back never asks kb_curation for reviewer_email (tests/kb_curation_no_anon_email.test.js): the writes
 *     select only the key, field and value.
 *   - settled(rows) is person-settled wins (CLAUDE.md): a person's row outranks any machine row whatever its age.
 *
 * Legacy writers are not moved onto this file; they retire with their tabs (plan section 3a, last bullet). */
(function () {
  "use strict";
  var REST = "https://hvuwhnbuahrtptokpqfh.supabase.co/rest/v1";
  var BATCH = 200;
  var KB_SELECT = "course_id,field,value,reviewed_at";
  var SIGN_IN_TEXT = "Sign in to save. The team phrase opens the lists; a save needs your magic link.";
  /* Decision tables a tab may write besides kb_curation. Each names its key and the columns that record who saved
     and when, so the stamp is always the signed-in email and never a value a tab supplies. */
  var DECISION_TABLES = {
    cr_reference_decisions: { key: "group_key", by: "updated_by", at: "updated_at" }
  };

  function sess() { return window.CPL_SESSION || null; }
  function teamPhrase() {
    try { return !!(window.localStorage && window.localStorage.getItem("cpl_team_pass")); } catch (e) { return false; }
  }
  /* Who may save right now: "signed_in", "phrase_only" or "signed_out". Read without renewing. */
  function standing() {
    var S = sess(), s = null;
    try { s = S && S.get ? S.get() : null; } catch (e) { s = null; }
    if (s && s.access_token && s.email && (!S.isFresh || S.isFresh(s))) return "signed_in";
    return teamPhrase() ? "phrase_only" : "signed_out";
  }
  /* The session at the moment of a write: the keeper renews a token near expiry; null means no save may be sent. */
  function reviewer() {
    var S = sess();
    if (!S || typeof S.ensureFresh !== "function") return Promise.resolve(null);
    return Promise.resolve(S.ensureFresh()).then(function (s) {
      return s && s.access_token && s.email ? s : null;
    }, function () { return null; });
  }
  function refusal(reason, extra) {
    var out = { ok: false, reason: reason, saved: 0, refused: 0 };
    if (extra) for (var k in extra) out[k] = extra[k];
    return out;
  }
  function notSignedIn() { return refusal(teamPhrase() ? "phrase_only" : "signed_out"); }
  function headers(extra) { return sess().authHeaders(extra); }
  function chunks(list) {
    var out = [];
    for (var i = 0; i < list.length; i += BATCH) out.push(list.slice(i, i + BATCH));
    return out;
  }
  function body(r) {
    return r.json().then(function (arr) { return Array.isArray(arr) ? arr : (arr ? [arr] : []); }, function () { return []; });
  }
  /* Send each batch in turn; a batch the server refuses (a non-2xx, or 2xx with fewer rows back than sent) is
     counted, and the batches after it still go, so one bad row never hides the rest. With keep (add), a row that did
     not come back was already there and stays as it was: it is kept, not refused. */
  function sendBatches(batches, send, keep) {
    var res = { ok: true, saved: 0, refused: 0, rows: [], status: 0 };
    if (keep) res.kept = 0;
    return batches.reduce(function (p, batch) {
      return p.then(function () {
        return send(batch).then(function (r) {
          res.status = r.status;
          if (r.status === 401) res.lapsed = true;
          if (!r.ok) { res.refused += batch.length; return; }
          return body(r).then(function (arr) {
            res.saved += arr.length;
            res[keep ? "kept" : "refused"] += Math.max(0, batch.length - arr.length);
            res.rows = res.rows.concat(arr);
          });
        }, function () { res.refused += batch.length; });
      });
    }, Promise.resolve()).then(function () {
      res.ok = res.refused === 0 && (res.saved > 0 || !!keep);
      if (!res.ok) res.reason = res.lapsed ? "lapsed" : "refused";
      return res;
    });
  }
  function cleanRows(rows) {
    return (Array.isArray(rows) ? rows : [rows]).filter(function (r) { return r && typeof r === "object"; });
  }
  /* A kb_curation row needs both halves of its key, or it would save under "undefined". */
  function keyed(rows) {
    return cleanRows(rows).filter(function (r) {
      return r.course_id != null && String(r.course_id) !== "" && r.field != null && String(r.field) !== "";
    });
  }

  /* put(rows): kb_curation saves, each { course_id, field, value }. The value is sent as given (a string; an object
     is JSON-encoded the way commons_subjects.js writes it). reviewer_email is always the signed-in email.
     A row with stamp: true also carries reviewed_at, this moment: an upsert keeps a row's FIRST reviewed_at, and the
     nightly exhibit fold re-points a reviewed title only for a newer save (kb/_fold_unclassified.py, its revise lane).
     Stamped and plain rows go in separate batches, because PostgREST refuses a batch whose rows differ in keys. */
  function put(rows) { return write(rows, false); }

  /* add(rows): the same rows, saved only where the course and the field hold none (one confirm of many courses). put replaces the
     row under its key; add never does, whoever saved it. rows in the answer are the ones that landed and kept counts the ones
     that were already there, so a Take back names only what this press added. */
  function add(rows) { return write(rows, true); }

  function write(rows, keep) {
    rows = keyed(rows);
    if (!rows.length) return Promise.resolve(refusal("empty"));
    return reviewer().then(function (s) {
      if (!s) return notSignedIn();
      var now = new Date().toISOString(), stamped = [], plain = [];
      rows.forEach(function (r) {
        var v = r.value, o = { course_id: String(r.course_id), field: String(r.field),
          value: v != null && typeof v === "object" ? JSON.stringify(v) : v, reviewer_email: s.email };
        if (r.stamp === true) { o.reviewed_at = now; stamped.push(o); } else plain.push(o);
      });
      return sendBatches(chunks(stamped).concat(chunks(plain)), function (batch) {
        return fetch(REST + "/kb_curation?on_conflict=course_id,field&select=" + KB_SELECT, { method: "POST",
          headers: headers({ "Content-Type": "application/json", Prefer: "resolution=" + (keep ? "ignore" : "merge") + "-duplicates,return=representation" }),
          body: JSON.stringify(batch) });
      }, keep);
    });
  }

  /* swap(rows): each { course_id, field, value, at } has its value replaced only while it is still the row the page read: at is that
     row's reviewed_at. A row someone changed since stays theirs, and is counted as kept. */
  function swap(rows) {
    rows = keyed(rows).filter(function (r) { return r.at; });
    if (!rows.length) return Promise.resolve(refusal("empty"));
    return reviewer().then(function (s) {
      if (!s) return notSignedIn();
      var now = new Date().toISOString(), sets = {}, batches = [];
      rows.forEach(function (r) {
        var v = r.value != null && typeof r.value === "object" ? JSON.stringify(r.value) : r.value, id = JSON.stringify([String(r.field), String(r.at), v]);
        (sets[id] = sets[id] || { field: String(r.field), at: String(r.at), value: v, ids: [] }).ids.push(String(r.course_id));
      });
      Object.keys(sets).forEach(function (id) { chunks(sets[id].ids).forEach(function (ids) { ids.of = sets[id]; batches.push(ids); }); });
      return sendBatches(batches, function (ids) {
        return fetch(REST + "/kb_curation?course_id=in.(" + idList(ids) + ")&field=eq." + encodeURIComponent(ids.of.field) + "&reviewed_at=eq." + encodeURIComponent(ids.of.at) + "&select=" + KB_SELECT,
          { method: "PATCH", headers: headers({ "Content-Type": "application/json", Prefer: "return=representation" }), body: JSON.stringify({ value: ids.of.value, reviewer_email: s.email, reviewed_at: now }) });
      }, true);
    });
  }
  /* fill(rows): a row with at is swapped, any other is added. Neither writes over a row the page did not read. */
  function fill(rows) {
    rows = keyed(rows);
    var old = rows.filter(function (r) { return r.at; }), fresh = rows.filter(function (r) { return !r.at; });
    if (!old.length) return add(fresh);
    return (fresh.length ? add(fresh) : Promise.resolve({ ok: true, rows: [] })).then(function (a) {
      if (!a.ok && !a.saved) return a;
      return swap(old).then(function (b) {
        function sum(k) { return (a[k] || 0) + (b[k] || 0); }
        return { ok: a.ok && b.ok, reason: a.reason || b.reason, saved: sum("saved"), kept: sum("kept"), refused: sum("refused"), rows: (a.rows || []).concat(b.rows || []), status: b.status };
      });
    });
  }

  /* take(keys): take back the signed-in reviewer's own saves, each { course_id, field }. Grouped by field so one
     DELETE carries up to 200 keys. A key with no row of the reviewer's comes back uncounted, never as an error. */
  function take(keys) {
    keys = keyed(keys);
    /* A key with a value is a row the save replaced: it gets that value again. Its rows go back only when every row the save added came back. */
    var back = keys.filter(function (k) { return k.value !== undefined; }), gone = keys.filter(function (k) { return k.value === undefined; });
    if (!back.length) return drop(gone);
    return (gone.length ? drop(gone) : Promise.resolve({ ok: true, taken: 0, status: 0 })).then(function (res) {
      if (!res.ok || res.taken < gone.length) return res;
      return swap(back).then(function (b) {
        res.taken += b.saved || 0; res.ok = b.ok && res.taken > 0; res.rows = b.rows || [];   /* the rows filed again, each with its new time */
        if (!res.ok) res.reason = b.reason || "nothing_of_yours";
        return res;
      });
    });
  }
  function idList(ids) { return encodeURIComponent(ids.map(function (id) { return '"' + id.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }).join(",")); }
  function drop(keys) {
    if (!keys.length) return Promise.resolve(refusal("empty"));
    return reviewer().then(function (s) {
      if (!s) return notSignedIn();
      /* A key with at (the time the save answered with) goes only while that save still stands: a later one on the same course stays. */
      var sets = {}, batches = [];
      keys.forEach(function (k) {
        var id = String(k.field) + "|" + String(k.at || ""), b = sets[id] = sets[id] || { field: String(k.field), at: String(k.at || ""), ids: [] };
        b.ids.push(String(k.course_id));
      });
      Object.keys(sets).sort().forEach(function (id) {
        chunks(sets[id].ids).forEach(function (ids) { batches.push({ field: sets[id].field, at: sets[id].at, ids: ids }); });
      });
      var res = { ok: true, taken: 0, status: 0 };
      return batches.reduce(function (p, b) {
        return p.then(function () {
          return fetch(REST + "/kb_curation?course_id=in.(" + idList(b.ids) + ")&field=eq." + encodeURIComponent(b.field)
            + "&reviewer_email=eq." + encodeURIComponent(s.email) + (b.at ? "&reviewed_at=eq." + encodeURIComponent(b.at) : "") + "&select=course_id,field",
            { method: "DELETE", headers: headers({ Prefer: "return=representation" }) })
            .then(function (r) {
              res.status = r.status;
              if (!r.ok) { res.ok = false; res.reason = r.status === 401 ? "lapsed" : "refused"; return; }
              return body(r).then(function (arr) { res.taken += arr.length; });
            }, function () { res.ok = false; res.reason = "refused"; });
        });
      }, Promise.resolve()).then(function () {
        if (res.ok && !res.taken) { res.ok = false; res.reason = "nothing_of_yours"; }
        return res;
      });
    });
  }

  /* decide(table, rows): a decision-table save (DECISION_TABLES). Upserts on the table's key and stamps who and when
     itself. cr_reference_decisions has no delete policy yet, so a take-back there is a decide() back to the open
     state (plan section 3a, the CRs adapter), never a DELETE. */
  function decide(table, rows) {
    var spec = DECISION_TABLES[table];
    if (!spec) return Promise.resolve(refusal("unknown_table"));
    rows = cleanRows(rows).filter(function (r) { return r[spec.key] != null && String(r[spec.key]) !== ""; });
    if (!rows.length) return Promise.resolve(refusal("empty"));
    return reviewer().then(function (s) {
      if (!s) return notSignedIn();
      var now = new Date().toISOString();
      var payload = rows.map(function (r) {
        var o = {};
        for (var k in r) if (k !== spec.by && k !== spec.at) o[k] = r[k];
        o[spec.by] = s.email;
        o[spec.at] = now;
        return o;
      });
      return sendBatches(chunks(payload), function (batch) {
        return fetch(REST + "/" + table + "?on_conflict=" + spec.key + "&select=" + spec.key, { method: "POST",
          headers: headers({ "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" }),
          body: JSON.stringify(batch) });
      });
    });
  }

  /* rpc(name, args): a signed-in call to a database function. Answers { ok, status, data }. */
  function rpc(name, args) {
    if (!/^[a-z0-9_]+$/.test(String(name || ""))) return Promise.resolve(refusal("bad_name"));
    return reviewer().then(function (s) {
      if (!s) return notSignedIn();
      return fetch(REST + "/rpc/" + name, { method: "POST",
        headers: headers({ "Content-Type": "application/json" }), body: JSON.stringify(args || {}) })
        .then(function (r) {
          return r.json().then(function (j) { return j; }, function () { return null; }).then(function (data) {
            var out = { ok: r.ok, status: r.status, data: data };
            if (!r.ok) out.reason = r.status === 401 ? "lapsed" : "refused";
            return out;
          });
        }, function () { return refusal("refused"); });
    });
  }

  /* Who a saved row speaks for. "person": a signed-in reviewer's email, or a bot row that carries a person's ruling
     (cobix@bot · Sam Lee ruling ..., ... bulk confirm ..., or a sam-rulings-s<N>@bot cohort, which files his typed
     rulings). "machine": any other @bot row, an AI pre-fill included. A row's via (ai-assist and the like) never
     changes its rank: a save made through AI Assist is the signed-in person's because the email is theirs. */
  function rank(by) {
    var b = String(by == null ? "" : by).trim();
    if (!b) return "machine";
    if (!/@bot\b/i.test(b)) return "person";
    if (/@bot\s*·\s*.+\b(ruling|bulk confirm)\b/i.test(b)) return "person";
    if (/^[a-z0-9-]*rulings?-s\d+[a-z]?@bot$/i.test(b)) return "person";
    return "machine";
  }
  /* settled(rows): the one row that stands among saves for the same thing. Each row carries who (by, or
     reviewer_email / updated_by) and when (at, or created_at / updated_at). A person's row wins whatever its age;
     between two of one rank, the newer wins. Answers null for no rows. */
  function whoOf(r) { return r.by != null ? r.by : (r.reviewer_email != null ? r.reviewer_email : (r.reviewer_label != null ? r.reviewer_label : r.updated_by)); }
  /* kb_curation stamps reviewed_at; cr_reference_decisions stamps updated_at (COBIx on #5144). */
  function whenOf(r) {
    var t = r.at != null ? r.at : (r.reviewed_at != null ? r.reviewed_at : (r.updated_at != null ? r.updated_at : r.created_at));
    return String(t == null ? "" : t);
  }
  function settled(rows) {
    var best = null, bestPerson = false, bestAt = "";
    cleanRows(rows || []).forEach(function (r) {
      var person = rank(whoOf(r)) === "person", at = whenOf(r);
      if (best && bestPerson && !person) return;
      if (best && bestPerson === person && bestAt >= at) return;
      best = r; bestPerson = person; bestAt = at;
    });
    return best ? { row: best, person: bestPerson } : null;
  }

  /* An adapter is a plain object: confirm(row), edit(row, text), hold(row, note) return row shapes for put() or
     decide(); read() returns rows or a promise of them. adapter(spec) checks the shape once, when a tab declares it,
     so a missing method fails at load rather than on a person's first save. */
  var ADAPTER_METHODS = ["confirm", "edit", "hold", "read"];
  function adapter(spec) {
    if (!spec || typeof spec !== "object") throw new Error("CPL_COMMONS_SAVE.adapter: an adapter is a plain object");
    var missing = ADAPTER_METHODS.filter(function (m) { return typeof spec[m] !== "function"; });
    if (missing.length) throw new Error("CPL_COMMONS_SAVE.adapter: missing " + missing.join(", "));
    return spec;
  }
  /* A hold is a person's save under the tab's key: field list_hold, value { note, at }. Take back clears it. */
  function holdRow(key, note) {
    return { course_id: String(key), field: "list_hold", value: { note: String(note || ""), at: new Date().toISOString() } };
  }

  window.CPL_COMMONS_SAVE = {
    put: put, add: add, swap: swap, fill: fill, take: take, decide: decide, rpc: rpc,
    settled: settled, rank: rank, standing: standing,
    adapter: adapter, holdRow: holdRow,
    BATCH: BATCH, SIGN_IN_TEXT: SIGN_IN_TEXT, HOLD_FIELD: "list_hold", DECISION_TABLES: DECISION_TABLES
  };
})();
