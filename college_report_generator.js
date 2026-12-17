/*
 * CPL Dashboard — College Custom Report Generator
 *
 * Sibling to report_generator.js, but scoped to the College Activity panel:
 * - User picks any subset of colleges from a tier-grouped checkbox list.
 * - Audience picker reuses the same six audiences as the project report.
 * - Per-college outcomes are compared against tier averages and statewide totals,
 *   both computed client-side from window.COLLEGE_ACTIVITY_DATA.
 * - The CPL Knowledge Base excerpt (window.CPL_KB, injected at pipeline build
 *   time from CPL-Initiative/cpl-knowledge-base) is included in the prompt so
 *   Claude's commentary is grounded in authoritative CPL framing.
 *
 * Requires:
 *   window.CPL_WRITER             — cpl_writer.js, the one writer module (the voice, the
 *                                   words, the naming rule, the audiences, the one model and
 *                                   the proxy call; Sam's Sheet 118 ruling 5): this file
 *                                   names no model and keeps no copy
 *   window.COLLEGE_ACTIVITY_DATA  — per-college outcomes
 *   window.COLLEGE_DISCIPLINE_DETAIL — per-college discipline breakdown
 *   window.CPL_KB                 — KB excerpt (optional; omitted if missing)
 *   window.docx                   — docx library (lazy-loaded from docx.min.js)
 */

(function () {
    'use strict';

    // The one writer module (cpl_writer.js, window.CPL_WRITER, static in both HTMLs before
    // this file): the shared rules, the one model and the proxy call.
    var W = window.CPL_WRITER;
    if (!W) throw new Error('college_report_generator.js needs cpl_writer.js loaded first (window.CPL_WRITER)');

    // ── The six report audiences, the writer's (REPORT_AUDIENCES, shared with report_generator.js) ──
    var AUDIENCES = W.REPORT_AUDIENCES;

    // ── Lazy-load docx library (shared file from CDN/local) ──
    var docxLoaded = false;
    function ensureDocxLib(cb) {
        if (docxLoaded || window.docx) { docxLoaded = true; cb(); return; }
        var s = document.createElement('script');
        s.src = 'docx.min.js';
        s.onload = function () { docxLoaded = true; cb(); };
        s.onerror = function () { alert('Failed to load docx library.'); };
        document.head.appendChild(s);
    }

    // ── Helpers ──
    function fmtNum(n) { return (n == null || isNaN(n)) ? '—' : Math.round(n).toLocaleString(); }
    function fmtPct(n) { return (n == null || isNaN(n)) ? '—' : (Math.round(n * 10) / 10) + '%'; }
    function fmtDollar(n) {
        if (n == null || isNaN(n)) return '—';
        if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
        if (n >= 1e6) return '$' + Math.round(n / 1e6) + 'M';
        if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
        return '$' + Math.round(n).toLocaleString();
    }

    function getRows() {
        // Prefer the full college list (so benchmarks are statewide); fall back to filtered.
        return (window._caAllData && window._caAllData.length) ? window._caAllData
             : (window.COLLEGE_ACTIVITY_DATA || []);
    }

    // ── Compute tier averages + statewide totals from the full college list ──
    var BENCHMARK_FIELDS = ['students','veterans','working_adults','apprentices',
        'eligible_units','transcribed_units','exhibits','credit_recs','disciplines',
        'savings','year_impact','trans_rate','criteria_met'];

    function computeBenchmarks() {
        var rows = getRows();
        var tiers = {};
        var statewide = { count: rows.length };
        BENCHMARK_FIELDS.forEach(function (f) { statewide[f] = 0; });
        rows.forEach(function (r) {
            var t = r.tier || 'Inactive';
            if (!tiers[t]) {
                tiers[t] = { count: 0 };
                BENCHMARK_FIELDS.forEach(function (f) { tiers[t][f] = 0; });
            }
            tiers[t].count++;
            BENCHMARK_FIELDS.forEach(function (f) {
                var v = +r[f] || 0;
                tiers[t][f] += v;
                statewide[f] += v;
            });
        });
        // Convert sums to averages (keep trans_rate as average, others as average per college).
        Object.keys(tiers).forEach(function (t) {
            var bucket = tiers[t];
            BENCHMARK_FIELDS.forEach(function (f) {
                bucket[f + '_avg'] = bucket.count ? bucket[f] / bucket.count : 0;
            });
        });
        BENCHMARK_FIELDS.forEach(function (f) {
            statewide[f + '_avg'] = statewide.count ? statewide[f] / statewide.count : 0;
        });
        return { tiers: tiers, statewide: statewide };
    }

    // ── College groups: Strong Workforce region and ASCCC area (asked in session, 2026-12-17) ──
    // "add a strong workforce region selector to the college categories so the team can generate a report for a sw
    // region (and an asccc region) with 1 click." The Strong Workforce roster is swp_region_data.js
    // (window.CPL_SWP_REGIONS, resolved from map_colleges.swp_region), loaded on first open; the ASCCC area is
    // college_lookup.js's ascccArea (window.CCC_COLLEGE_LOOKUP). Names match with accents and punctuation set aside,
    // so MAP's "Canada College" finds the roster's "Cañada College".
    function normName(s) {
        return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
    }
    var swpLoading = null;
    function ensureSwp(cb) {
        if (window.CPL_SWP_REGIONS) { cb(); return; }
        if (window.CPL_TABS && typeof window.CPL_TABS.loadScript === 'function') {
            window.CPL_TABS.loadScript('swp_region_data.js', 'CPL_SWP_REGIONS', function () { cb(); });
            return;
        }
        if (!swpLoading) {
            swpLoading = [];
            var s = document.createElement('script');
            s.src = 'swp_region_data.js';
            var done = function () { var q = swpLoading; swpLoading = null; q.forEach(function (f) { f(); }); };
            s.onload = done; s.onerror = done;
            document.head.appendChild(s);
        }
        swpLoading.push(cb);
    }
    // [{ key, label, colleges: [names as the table has them] }], largest first is not wanted: regions keep their names' order.
    function swpGroups(rows) {
        var byNorm = {};
        rows.forEach(function (r) { byNorm[normName(r.college)] = r.college; });
        var D = window.CPL_SWP_REGIONS, out = [];
        if (D && D.regions) {
            Object.keys(D.regions).forEach(function (k) {
                var reg = D.regions[k], names = [];
                (reg.colleges || []).forEach(function (n) { var hit = byNorm[normName(n)]; if (hit) names.push(hit); });
                if (names.length) out.push({ key: 'swp:' + k, label: reg.name, colleges: names });
            });
        } else {
            // The lookup's own region, when the roster cannot load.
            var L = window.CCC_COLLEGE_LOOKUP || {}, by = {};
            var lk = {};
            Object.keys(L).forEach(function (n) { lk[normName(n)] = L[n]; });
            rows.forEach(function (r) {
                var info = lk[normName(r.college)], reg = info && info.swRegion;
                if (!reg) return;
                reg = reg.replace(/\s*\(Region \d+\)\s*$/, '');
                (by[reg] = by[reg] || []).push(r.college);
            });
            Object.keys(by).sort().forEach(function (reg) { out.push({ key: 'swp:' + reg, label: reg, colleges: by[reg] }); });
        }
        return out.sort(function (a, b) { return a.label.localeCompare(b.label); });
    }
    function ascccGroups(rows) {
        var L = window.CCC_COLLEGE_LOOKUP || {}, lk = {}, by = {};
        Object.keys(L).forEach(function (n) { lk[normName(n)] = L[n]; });
        rows.forEach(function (r) {
            var info = lk[normName(r.college)], a = info && info.ascccArea;
            if (a) (by[a] = by[a] || []).push(r.college);
        });
        return Object.keys(by).sort().map(function (a) { return { key: 'asccc:' + a, label: 'ASCCC Area ' + a, colleges: by[a] }; });
    }

    // ── The window (First Light, 2026-12-17 pass) ──
    // Controls are underlined words; the one next step, Generate report, is a filled button at the top and the bottom.
    // Tokens only, no raw hex, no glyphs. A dialog: Escape and Close shut it, focus goes to it on open and back after.
    var CSS_ID = 'crpt-css';
    function ensureCss() {
        if (document.getElementById(CSS_ID)) return;
        var css = document.createElement('style');
        css.id = CSS_ID;
        css.textContent = ''
            + '#collegeReportModal{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.45);overflow-y:auto;padding:clamp(0.5rem,3vw,2rem);}'
            + '#collegeReportModal .crpt-box{max-width:820px;margin:0 auto;background:var(--surface-opaque);color:var(--text-body);border:1px solid var(--border);border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,0.2);font-family:"Source Sans 3",Arial,sans-serif;}'
            + '#collegeReportModal .crpt-head{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:0.9rem 1.25rem;border-bottom:1px solid var(--border);}'
            + '#collegeReportModal h2{margin:0;font-size:clamp(1rem,2.4vw,1.2rem);color:var(--text-strong);}'
            + '#collegeReportModal .crpt-body{padding:1rem 1.25rem 1.25rem;}'
            + '#collegeReportModal .crpt-word{background:none;border:0;border-radius:0;padding:2px 0;min-height:24px;font:inherit;font-size:0.82rem;font-weight:600;color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;}'
            + '#collegeReportModal .crpt-word:hover{text-decoration-thickness:2px;}'
            + '#collegeReportModal .crpt-go{display:block;width:100%;min-height:44px;padding:0.6rem 1rem;border:0;border-radius:6px;background:var(--cobalt);color:var(--on-accent);font:inherit;font-weight:700;font-size:0.95rem;cursor:pointer;}'
            + '#collegeReportModal .crpt-go:disabled{opacity:0.6;cursor:progress;}'
            + '#collegeReportModal :focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}'
            + '#collegeReportModal label.crpt-lbl{display:block;font-weight:700;color:var(--text-strong);font-size:0.85rem;margin:0 0 0.3rem;}'
            + '#collegeReportModal select,#collegeReportModal input[type=search]{width:100%;min-height:36px;padding:0.35rem 0.5rem;border:1px solid var(--border);border-radius:4px;background:var(--surface-opaque);color:var(--text-body);font:inherit;font-size:0.85rem;box-sizing:border-box;}'
            + '#collegeReportModal .crpt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.75rem 1rem;margin:0 0 0.9rem;}'
            + '#collegeReportModal .crpt-words{display:flex;flex-wrap:wrap;gap:0.25rem 1rem;align-items:center;margin:0 0 0.75rem;}'
            + '#collegeReportModal .crpt-count{font-size:0.85rem;color:var(--text-strong);font-weight:600;margin:0.6rem 0;}'
            + '#collegeReportModal .crpt-tier{border:1px solid var(--border);border-radius:6px;margin:0 0 0.75rem;}'
            + '#collegeReportModal .crpt-tier-head{display:flex;justify-content:space-between;align-items:center;padding:0.35rem 0.75rem;border-bottom:1px solid var(--border);font-weight:700;color:var(--text-strong);font-size:0.85rem;}'
            + '#collegeReportModal .crpt-list{max-height:180px;overflow-y:auto;padding:0.3rem 0.75rem;}'
            + '#collegeReportModal .crpt-row{display:flex;align-items:center;gap:0.5rem;min-height:28px;font-size:0.82rem;color:var(--text-strong);cursor:pointer;}'
            + '#collegeReportModal .crpt-row input{width:18px;height:18px;accent-color:var(--cobalt);margin:0;}'
            + '#collegeReportModal .crpt-row .crpt-n{margin-left:auto;color:var(--text-muted);font-size:0.75rem;white-space:nowrap;}'
            + '#collegeReportModal .crpt-hint{font-size:0.75rem;color:var(--text-muted);margin:0.25rem 0 0;}'
            + '#collegeReportModal .crpt-status{font-size:0.82rem;color:var(--text-body);margin:0.75rem 0;min-height:1.2em;}'
            + '#collegeReportModal .crpt-status[data-tone=err]{color:var(--crimson);}'
            + '#collegeReportModal .crpt-outputs{display:flex;flex-wrap:wrap;gap:0.25rem 1.25rem;margin:0 0 0.75rem;font-size:0.82rem;}'
            + '@media (max-width:560px){#collegeReportModal .crpt-grid{grid-template-columns:1fr;}}'
            + '@media (prefers-reduced-motion:reduce){#collegeReportModal *{animation:none !important;transition:none !important;}}';
        document.head.appendChild(css);
    }
    function escH(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function studentsWords(n) {
        if (n == null || n === '' || (typeof n === 'number' && isNaN(n))) return 'no MAP students yet';
        if (typeof n !== 'number') return escH(n) + ' students';
        return n === 1 ? '1 student' : Math.round(n).toLocaleString() + ' students';
    }
    // The group the picks came from, for the report's title ("Los Angeles CPL Update"); cleared by any hand pick.
    var pickedGroup = null;
    var groups = { swp: [], asccc: [] };
    var lastFocus = null;

    function groupOptions(list, first) {
        return '<option value="">' + first + '</option>' + list.map(function (g) {
            return '<option value="' + escH(g.key) + '">' + escH(g.label) + ' (' + g.colleges.length + ')</option>';
        }).join('');
    }

    function buildModal() {
        var rows = getRows();
        if (!rows.length) return;
        ensureCss();

        var tierOrder = ['Leading', 'Advancing', 'Inactive'];
        var grouped = {};
        tierOrder.forEach(function (t) { grouped[t] = []; });
        rows.forEach(function (r) { (grouped[r.tier] ? grouped[r.tier] : grouped.Inactive).push(r); });
        Object.keys(grouped).forEach(function (t) {
            grouped[t].sort(function (a, b) { return (+b.students || 0) - (+a.students || 0); });
        });
        groups.asccc = ascccGroups(rows);
        groups.swp = swpGroups(rows);

        var kbBytes = (window.CPL_KB || '').length;
        var h = '';
        h += '<div id="collegeReportModal" style="display:none;">';
        h += '<div class="crpt-box" role="dialog" aria-modal="true" aria-labelledby="collegeReportTitle" tabindex="-1">';
        h += '<div class="crpt-head"><h2 id="collegeReportTitle">College CPL Update report</h2>';
        h += '<button type="button" id="collegeReportModalClose" class="crpt-word">Close</button></div>';
        h += '<div class="crpt-body">';
        h += '<p class="crpt-hint" style="margin:0 0 0.75rem;">Pick colleges, then generate. Each report shows where a college stands, the credit it could adopt from other colleges, and its next steps.</p>';
        h += '<button type="button" class="crpt-go" data-crpt-go="top">Generate report</button>';
        h += '<p class="crpt-count" id="collegeReportCount" aria-live="polite">No colleges picked yet.</p>';

        h += '<div class="crpt-grid">';
        h += '<div><label class="crpt-lbl" for="collegeReportAudience">Who will read it</label><select id="collegeReportAudience">';
        // College leaders first: the update goes to a college (the old default was legislators, the list's first).
        AUDIENCES.forEach(function (a) { h += '<option value="' + escH(a.id) + '"' + (a.id === 'ccc_leaders' ? ' selected' : '') + '>' + escH(a.label) + '</option>'; });
        h += '</select></div>';
        h += '<div><label class="crpt-lbl" for="collegeReportSearch">Find a college</label>'
            + '<input type="search" id="collegeReportSearch" placeholder="Type part of a name" autocomplete="off"></div>';
        h += '<div><label class="crpt-lbl" for="collegeReportSwp">Strong Workforce region</label>'
            + '<select id="collegeReportSwp" data-group="swp">' + groupOptions(groups.swp, 'Pick a region') + '</select></div>';
        h += '<div><label class="crpt-lbl" for="collegeReportAsccc">ASCCC area</label>'
            + '<select id="collegeReportAsccc" data-group="asccc">' + groupOptions(groups.asccc, 'Pick an area') + '</select></div>';
        h += '</div>';
        h += '<p class="crpt-hint" style="margin:-0.4rem 0 0.6rem;">A region or area picks exactly its colleges, in place of any picked before.</p>';

        h += '<div class="crpt-words" role="group" aria-label="Pick colleges">';
        h += '<button type="button" class="crpt-word crpt-sel-btn" data-action="all">All colleges</button>';
        h += '<button type="button" class="crpt-word crpt-sel-btn" data-action="leading">Leading tier</button>';
        h += '<button type="button" class="crpt-word crpt-sel-btn" data-action="stars">Colleges with a Veteran Sprint star</button>';
        var filtered = window._caFilteredData || [];
        if (filtered.length && filtered.length < rows.length) {
            h += '<button type="button" class="crpt-word crpt-sel-btn" data-action="filtered">The ' + filtered.length + ' colleges the table shows</button>';
        }
        h += '<button type="button" class="crpt-word crpt-sel-btn" data-action="none">Clear all</button>';
        h += '</div>';

        tierOrder.forEach(function (tier) {
            var list = grouped[tier];
            if (!list.length) return;
            var hid = 'crpt-tier-' + tier.toLowerCase();
            h += '<div class="crpt-tier" role="group" aria-labelledby="' + hid + '">';
            h += '<div class="crpt-tier-head"><span id="' + hid + '">' + tier + ' <span style="color:var(--text-muted);font-weight:400;">(' + list.length + ')</span></span>';
            h += '<button type="button" class="crpt-word crpt-tier-toggle" data-tier="' + tier + '">Pick all ' + tier + '</button></div>';
            h += '<div class="crpt-list">';
            list.forEach(function (r) {
                var key = encodeURIComponent(r.college);
                h += '<label class="crpt-row" data-name="' + escH(normName(r.college)) + '">';
                h += '<input type="checkbox" class="crpt-college-cb" data-tier="' + tier + '" data-college="' + key + '">';
                h += '<span>' + escH(r.college) + '</span><span class="crpt-n">' + studentsWords(r.students) + '</span></label>';
            });
            h += '</div></div>';
        });

        h += '<fieldset class="crpt-outputs" style="border:0;padding:0;"><legend class="crpt-lbl">What it makes</legend>';
        h += '<label class="crpt-row"><input type="checkbox" id="collegeReportWord" checked> A Word document</label>';
        h += '<label class="crpt-row"><input type="checkbox" id="collegeReportLibrary"> A copy filed in the Library, to share as a link</label>';
        h += '</fieldset>';
        h += '<p class="crpt-hint">' + (kbBytes
            ? 'The CPL Knowledge Base goes with the request (' + kbBytes.toLocaleString() + ' characters), so the writing follows its framing.'
            : 'The CPL Knowledge Base did not load, so the writing will be more general.') + '</p>';
        h += '<div id="collegeReportStatus" class="crpt-status" role="status" aria-live="polite"></div>';
        h += '<button type="button" id="collegeReportGenBtn" class="crpt-go" data-crpt-go="bottom">Generate report</button>';
        h += '</div></div></div>';

        var div = document.createElement('div');
        div.innerHTML = h;
        document.body.appendChild(div.firstChild);
        wireModal();
        // The roster loads on first open; its regions replace the lookup's when it arrives.
        if (!window.CPL_SWP_REGIONS) ensureSwp(function () {
            groups.swp = swpGroups(getRows());
            var sel = document.getElementById('collegeReportSwp');
            if (sel) sel.innerHTML = groupOptions(groups.swp, 'Pick a region');
        });
    }

    function boxes() { return Array.prototype.slice.call(document.querySelectorAll('.crpt-college-cb')); }
    function nameOf(cb) { return decodeURIComponent(cb.getAttribute('data-college')); }
    function updateCount() {
        var n = boxes().filter(function (cb) { return cb.checked; }).length;
        var el = document.getElementById('collegeReportCount');
        if (el) el.textContent = n ? (n === 1 ? '1 college picked' : n + ' colleges picked') + (pickedGroup ? ': ' + pickedGroup : '') + '.' : 'No colleges picked yet.';
    }
    function pickSet(set, label) {
        boxes().forEach(function (cb) { cb.checked = !!set[nameOf(cb)]; });
        pickedGroup = label || null;
        updateCount();
    }

    function wireModal() {
        var modal = document.getElementById('collegeReportModal');
        document.getElementById('collegeReportModalClose').onclick = closeModal;
        modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
        modal.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); closeModal(); } });
        modal.querySelectorAll('.crpt-sel-btn').forEach(function (btn) {
            btn.addEventListener('click', function () { handleSelectAction(btn.getAttribute('data-action')); });
        });
        modal.querySelectorAll('.crpt-tier-toggle').forEach(function (btn) {
            btn.addEventListener('click', function () { toggleTier(btn.getAttribute('data-tier')); });
        });
        modal.querySelectorAll('select[data-group]').forEach(function (sel) {
            sel.addEventListener('change', function () {
                var list = groups[sel.getAttribute('data-group')] || [];
                var g = list.find(function (x) { return x.key === sel.value; });
                modal.querySelectorAll('select[data-group]').forEach(function (o) { if (o !== sel) o.value = ''; });
                if (!g) return;
                var set = {};
                g.colleges.forEach(function (n) { set[n] = true; });
                pickSet(set, g.label);
            });
        });
        modal.addEventListener('change', function (e) {
            if (e.target && e.target.classList && e.target.classList.contains('crpt-college-cb')) {
                pickedGroup = null;
                modal.querySelectorAll('select[data-group]').forEach(function (o) { o.value = ''; });
                updateCount();
            }
        });
        var search = document.getElementById('collegeReportSearch');
        search.addEventListener('input', function () {
            var q = normName(search.value);
            modal.querySelectorAll('.crpt-row[data-name]').forEach(function (row) {
                row.style.display = !q || row.getAttribute('data-name').indexOf(q) >= 0 ? '' : 'none';
            });
        });
        modal.querySelectorAll('[data-crpt-go]').forEach(function (b) { b.addEventListener('click', generateReport); });
    }

    function handleSelectAction(action) {
        var set = {}, rows = getRows(), label = null;
        if (action === 'all') { rows.forEach(function (r) { set[r.college] = true; }); label = 'every college'; }
        else if (action === 'leading') { rows.forEach(function (r) { if (r.tier === 'Leading') set[r.college] = true; }); label = 'the Leading tier'; }
        else if (action === 'stars') {
            // A Veteran Sprint star (2026-12-16): the Veteran Star, or the older criteria star when JST data is absent.
            rows.forEach(function (r) { if (r.vstar || (!('vstar' in r) && (r.criteria_met || 0) >= 1)) set[r.college] = true; });
        } else if (action === 'filtered') { (window._caFilteredData || []).forEach(function (r) { set[r.college] = true; }); }
        var sw = document.querySelectorAll('#collegeReportModal select[data-group]');
        Array.prototype.forEach.call(sw, function (o) { o.value = ''; });
        pickSet(set, action === 'none' ? null : label);
    }

    function toggleTier(tier) {
        var cbs = boxes().filter(function (cb) { return cb.getAttribute('data-tier') === tier; });
        var anyUnchecked = cbs.some(function (cb) { return !cb.checked; });
        cbs.forEach(function (cb) { cb.checked = anyUnchecked; });
        pickedGroup = null;
        updateCount();
    }

    function openModal() {
        var m = document.getElementById('collegeReportModal');
        if (!m) { buildModal(); m = document.getElementById('collegeReportModal'); }
        if (!m) return;
        lastFocus = document.activeElement;
        m.style.display = 'block';
        var box = m.querySelector('.crpt-box');
        if (box && box.focus) box.focus();
    }

    function closeModal() {
        var m = document.getElementById('collegeReportModal');
        if (m) m.style.display = 'none';
        if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* gone */ } }
    }

    function setStatus(msg, tone) {
        var el = document.getElementById('collegeReportStatus');
        if (el) { el.textContent = msg; el.setAttribute('data-tone', tone === 'err' ? 'err' : ''); }
    }

    // ── Progress bar (replaces the Generate button while a report is in flight) ──
    var progressTimer = null;

    function ensureProgressUI() {
        if (document.getElementById('crpt-progress-css')) return;
        var css = document.createElement('style');
        css.id = 'crpt-progress-css';
        css.textContent =
            '@keyframes crpt-stripes { from { background-position: 0 0; } to { background-position: 40px 0; } }' +
            '.crpt-progress-track { width:100%;height:40px;background:var(--border);border-radius:6px;overflow:hidden;position:relative;font-family:inherit; }' +
            '.crpt-progress-fill { position:absolute;top:0;bottom:0;left:0;width:0%;background-color:var(--mustard-fill);' +
                'background-image:linear-gradient(135deg, rgba(255,255,255,0.28) 25%, transparent 25%, transparent 50%,' +
                ' rgba(255,255,255,0.28) 50%, rgba(255,255,255,0.28) 75%, transparent 75%);' +
                'background-size:40px 40px;animation:crpt-stripes 1s linear infinite;transition:width 0.4s ease; }' +
            '.crpt-progress-label { position:absolute;inset:0;display:flex;align-items:center;justify-content:center;' +
                'color:var(--text-strong);font-weight:700;font-size:0.9rem;z-index:1;pointer-events:none; }';
        document.head.appendChild(css);
    }

    function showProgress(label) {
        ensureProgressUI();
        var btn = document.getElementById('collegeReportGenBtn');
        if (!btn) return;
        var bar = document.getElementById('collegeReportGenProgress');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'collegeReportGenProgress';
            bar.className = 'crpt-progress-track';
            bar.innerHTML = '<div class="crpt-progress-fill"></div><div class="crpt-progress-label"></div>';
            btn.parentNode.insertBefore(bar, btn);
        }
        btn.style.display = 'none';
        bar.style.display = 'block';
        setProgress(0, label || 'Starting…');
    }

    function setProgress(pct, label) {
        var bar = document.getElementById('collegeReportGenProgress');
        if (!bar) return;
        var clamped = Math.min(100, Math.max(0, pct));
        var fill = bar.querySelector('.crpt-progress-fill');
        var lbl = bar.querySelector('.crpt-progress-label');
        if (fill) fill.style.width = clamped + '%';
        if (lbl) lbl.textContent = Math.round(clamped) + '%' + (label ? ' — ' + label : '');
    }

    function stopCreep() {
        if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    }

    // Logarithmic creep from `fromPct` toward `toPct` over ~`tauMs` (asymptotic — never reaches `toPct`).
    function startCreep(fromPct, toPct, tauMs, label) {
        stopCreep();
        var start = Date.now();
        setProgress(fromPct, label);
        progressTimer = setInterval(function () {
            var elapsed = Date.now() - start;
            var eased = 1 - Math.exp(-elapsed / tauMs);
            setProgress(fromPct + (toPct - fromPct) * eased, label);
        }, 250);
    }

    function hideProgress() {
        stopCreep();
        var btn = document.getElementById('collegeReportGenBtn');
        var bar = document.getElementById('collegeReportGenProgress');
        if (bar) bar.style.display = 'none';
        if (btn) btn.style.display = 'block';
    }

    // ── Selection + prompt building ──
    function getSelected() {
        var rows = getRows();
        var byName = {};
        rows.forEach(function (r) { byName[r.college] = r; });
        var picked = [];
        document.querySelectorAll('.crpt-college-cb:checked').forEach(function (cb) {
            var name = decodeURIComponent(cb.getAttribute('data-college'));
            if (byName[name]) picked.push(byName[name]);
        });
        var aud = document.getElementById('collegeReportAudience').value;
        var audience = AUDIENCES.find(function (a) { return a.id === aud; }) || AUDIENCES[AUDIENCES.length - 1];
        return { colleges: picked, audience: audience, group: pickedGroup,
            word: !document.getElementById('collegeReportWord') || document.getElementById('collegeReportWord').checked,
            library: !!(document.getElementById('collegeReportLibrary') && document.getElementById('collegeReportLibrary').checked) };
    }

    function disciplinesFor(college) {
        var detail = (window.COLLEGE_DISCIPLINE_DETAIL || {})[college];
        if (!detail) return '';
        // The eight largest, by exhibits; a zero is left unsaid ("0 recs" read as a gap the data does not show).
        var parts = Object.keys(detail).map(function (d) { return { d: d, v: detail[d] || {} }; })
            .filter(function (x) { return x.d !== 'Not Mapped' && (x.v.credit_recs || x.v.exhibits); })
            .sort(function (a, b) { return (b.v.exhibits || 0) - (a.v.exhibits || 0) || (b.v.credit_recs || 0) - (a.v.credit_recs || 0); })
            .slice(0, 8)
            .map(function (x) {
                var bits = [];
                if (x.v.exhibits) bits.push(x.v.exhibits + (x.v.exhibits === 1 ? ' exhibit' : ' exhibits'));
                if (x.v.credit_recs) bits.push(x.v.credit_recs + ' credit recs');
                return x.d + ' (' + bits.join(', ') + ')';
            });
        return parts.join('; ');
    }

    // ── What each college can work on (2026-12-17 refresh) ──
    // The report used to carry only the table's counts. It now carries what My College and CPL Pathways show a college:
    //   1. Credit it could adopt now: the regional CPL opportunity files (regional_cpl_opportunity_<region>.js, the
    //      same files My College reads), P1 "Adopt now" and P2 "Build first-in-state", with the top occupations.
    //   2. Recommended credentials it could adopt: the Credential Catalog (library/adopt/adopt_data.json, read once
    //      through adopt_panel.js), credentials with a statewide recommendation or a CPL-AI course match that another
    //      college already gives credit for and this college has a matching course for (CPL Pathways' credSet rule).
    //   3. Its Veteran Sprint stars, in the College Activity table's own words (CPL_COLLEGE_ACTIVITY_WORDS).
    // Each source is soft: one that does not load is named in the prompt as unavailable, and the report goes on.
    var ADOPT_URL = 'library/adopt/adopt_data.json';
    var REGION_FILE_MAX = 3;   // more regions than this and the opportunity files (1-3 MB each) are left out
    var TOP_N = 5;
    function loadScriptOnce(src, globalName) {
        return new Promise(function (resolve) {
            if (window[globalName]) { resolve(window[globalName]); return; }
            var t = setTimeout(function () { resolve(window[globalName] || null); }, 45000);
            var fin = function () { clearTimeout(t); resolve(window[globalName] || null); };
            if (window.CPL_TABS && typeof window.CPL_TABS.loadScript === 'function') {
                window.CPL_TABS.loadScript(src, globalName, fin);
                return;
            }
            var s = document.createElement('script');
            s.src = src; s.onload = fin; s.onerror = fin;
            document.head.appendChild(s);
        });
    }
    function loadAdoptCatalog() {
        var P = window.CPL_ADOPT_PANEL;
        if (P && typeof P.load === 'function') {
            return Promise.resolve(P.load(ADOPT_URL)).then(function (d) { return d || (P.catalog && P.catalog()) || null; }, function () { return null; });
        }
        if (typeof window.fetch !== 'function') return Promise.resolve(null);
        return window.fetch(ADOPT_URL, { cache: 'no-cache' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) { return d && Array.isArray(d.credentials) ? d : null; }, function () { return null; });
    }
    // The recommended credentials for one college (CPL Pathways' credSet, recs only), best first.
    function recsFor(D, college) {
        if (!D || !Array.isArray(D.credentials)) return null;
        var k = normName(college), at = -1;
        (D.colleges || []).forEach(function (c, i) { if (at < 0 && normName(c[0]) === k) at = i; });
        if (at < 0) return null;
        var out = [];
        D.credentials.forEach(function (c) {
            var a = c.a || [];
            if (!a.length || a.some(function (x) { return x[0] === at; })) return;
            var cc = (c.c || []).filter(function (x) { return x[0] === at; })[0];
            if (!cc) return;
            var sw = !!(c.sw && c.sw.length), ai = !!c.ai;
            if (!sw && !ai) return;
            out.push({ title: c.t, issuer: c.i || '', colleges: a.length, course: cc[1] || '', sw: sw, ai: ai,
                units: c.p != null ? Number(c.p) : null });
        });
        out.sort(function (x, y) { return ((y.sw ? 1 : 0) + (y.ai ? 1 : 0)) - ((x.sw ? 1 : 0) + (x.ai ? 1 : 0)) || y.colleges - x.colleges || x.title.localeCompare(y.title); });
        return out;
    }
    function regionCodeOf(college) {
        var R = window.CPL_SWP_REGIONS && window.CPL_SWP_REGIONS.regions, k = normName(college);
        if (!R) return null;
        for (var code in R) {
            if (Object.prototype.hasOwnProperty.call(R, code)
                && (R[code].colleges || []).some(function (n) { return normName(n) === k; })) return code;
        }
        return '';
    }
    function regionGlobal(code) { var s = String(code).toLowerCase().replace(/[^a-z0-9]/g, ''); return { file: 'regional_cpl_opportunity_' + s + '.js', name: 'CPL_REGIONAL_OPPS_' + s.toUpperCase() }; }
    function oppsFor(R, college) {
        if (!R || !R.colleges) return null;
        var k = normName(college), hit = null;
        Object.keys(R.colleges).forEach(function (n) { if (!hit && normName(n) === k) hit = R.colleges[n]; });
        if (!hit) return null;
        var rows = hit.rows || [];
        var top = rows.filter(function (r) { return r.priority === 'P1'; }).slice(0, TOP_N).map(function (r) {
            return { occupation: r.occupation, exhibits: (r.exhibits || []).slice(0, 2), course: (r.courses || [])[0] || '', types: r.cpl_types || [] };
        });
        var s = hit.summary || {};
        return { adoptNow: s.adopt_now || 0, already: s.already || 0, build: s.build || 0, top: top,
            asOf: R.meta && (R.meta.source_generated_at || R.meta.generated_at) ? String(R.meta.source_generated_at || R.meta.generated_at).slice(0, 10) : '' };
    }
    // { byCollege: { name: { opps, recs } }, notes: [words] }
    function gatherOpportunities(colleges, onStep) {
        var notes = [];
        return new Promise(function (resolve) { ensureSwp(resolve); }).then(function () {
            var codes = {};
            colleges.forEach(function (c) { var code = regionCodeOf(c.college); if (code) codes[code] = true; });
            var list = Object.keys(codes);
            var regionLoads;
            if (list.length > REGION_FILE_MAX) {
                notes.push('The credit-to-adopt detail by occupation is left out because the picks span ' + list.length + ' Strong Workforce regions; pick one to three regions for it.');
                regionLoads = Promise.resolve({});
            } else {
                if (onStep) onStep('Reading what each college could adopt…');
                regionLoads = Promise.all(list.map(function (code) {
                    var g = regionGlobal(code);
                    return loadScriptOnce(g.file, g.name).then(function (d) {
                        if (!d) notes.push('The credit-to-adopt detail for the ' + ((window.CPL_SWP_REGIONS.regions[code] || {}).name || code) + ' region did not load.');
                        return [code, d];
                    });
                })).then(function (pairs) { var o = {}; pairs.forEach(function (p) { o[p[0]] = p[1]; }); return o; });
            }
            if (onStep) onStep('Reading the Credential Catalog…');
            return Promise.all([regionLoads, loadAdoptCatalog()]).then(function (got) {
                var regions = got[0], D = got[1];
                if (!D) notes.push('The Credential Catalog did not load, so recommended credentials are left out.');
                // A trace for whoever finds a gap in a report (COBIx on #4967): what did not load, by name.
                var missing = Object.keys(regions).filter(function (k) { return !regions[k]; }).map(function (k) { return regionGlobal(k).file; });
                if (!D) missing.push(ADOPT_URL);
                if (missing.length && window.console && console.warn) console.warn('[College report] not loaded: ' + missing.join(', '));
                var byCollege = {};
                colleges.forEach(function (c) {
                    var code = regionCodeOf(c.college);
                    byCollege[c.college] = {
                        opps: code && regions[code] ? oppsFor(regions[code], c.college) : null,
                        recs: D ? recsFor(D, c.college) : null
                    };
                });
                return { byCollege: byCollege, notes: notes };
            });
        }, function () { return { byCollege: {}, notes: ['The opportunity sources did not load.'] }; });
    }
    function oppBlock(c, extra) {
        var x = (extra && extra.byCollege && extra.byCollege[c.college]) || {};
        var out = '';
        var words = window.CPL_COLLEGE_ACTIVITY_WORDS && typeof window.CPL_COLLEGE_ACTIVITY_WORDS.goals === 'function'
            ? window.CPL_COLLEGE_ACTIVITY_WORDS.goals(c) : '';
        if (words) out += '- Stars (team measures; describe progress, never a rank or a star count): ' + words + '\n';
        if (typeof c.map_eligible_units === 'number' && c.map_eligible_units > 0 && typeof c.map_transcribed_units === 'number') {
            out += '- Credit delivered: ' + fmtNum(c.map_transcribed_units) + ' of ' + fmtNum(c.map_eligible_units) + ' eligible units transcribed ('
                + fmtPct(c.map_transcribed_units / c.map_eligible_units * 100) + ')\n';
        }
        if (x.opps) {
            out += '- Credit it could adopt now (as of ' + (x.opps.asOf || 'the last regional run') + '): ' + fmtNum(x.opps.adoptNow)
                + ' occupations where the college teaches the courses, an exhibit already exists and the college is not on it yet; '
                + fmtNum(x.opps.build) + ' where it could build the first exhibit in the state\n';
            x.opps.top.forEach(function (t) {
                out += '  - ' + t.occupation + (t.exhibits.length ? ': exhibit ' + t.exhibits.join('; ') : '') + (t.course ? ' (its course ' + t.course + ')' : '')
                    + (t.types.length ? ' [' + t.types.join(', ') + ']' : '') + '\n';
            });
        }
        if (x.recs && x.recs.length) {
            out += '- Recommended credentials it could adopt (' + x.recs.length + ' in all; another college already gives credit and this college has a matching course):\n';
            x.recs.slice(0, TOP_N).forEach(function (r) {
                out += '  - ' + r.title + (r.issuer ? ' (' + r.issuer + ')' : '') + ': ' + r.colleges + (r.colleges === 1 ? ' college gives' : ' colleges give')
                    + ' credit' + (r.course ? '; matching course ' + r.course : '') + '; ' + [r.sw ? 'statewide recommendation' : '', r.ai ? 'CPL-AI course match' : ''].filter(Boolean).join(' and ') + '\n';
            });
        } else if (x.recs) {
            out += '- Recommended credentials it could adopt: none found today\n';
        }
        return out;
    }

    // The document's title: the college for one, the region or area for a group pick, else "Selected Colleges".
    function reportTitle(sel) {
        if (sel.colleges.length === 1) return sel.colleges[0].college + ' CPL Update';
        if (sel.group && /^ASCCC Area/.test(sel.group)) return sel.group + ' CPL Update';
        if (sel.group && sel.group !== 'every college' && sel.group !== 'the Leading tier') return sel.group + ' Region CPL Update';
        if (sel.group === 'every college') return 'Statewide CPL Update';
        return 'Selected Colleges CPL Update';
    }

    function buildPrompt(sel, bench, extra) {
        var kb = window.CPL_KB || '';
        var statewide = bench.statewide;
        var tiers = bench.tiers;

        var benchHeader = ''
            + '## Statewide Benchmarks (all ' + statewide.count + ' colleges)\n'
            + '- Students served: ' + fmtNum(statewide.students) + ' (avg ' + fmtNum(statewide.students_avg) + '/college)\n'
            + '- Veterans: ' + fmtNum(statewide.veterans) + ' (avg ' + fmtNum(statewide.veterans_avg) + '/college)\n'
            + '- Eligible units: ' + fmtNum(statewide.eligible_units) + ' (avg ' + fmtNum(statewide.eligible_units_avg) + '/college)\n'
            + '- Transcribed units: ' + fmtNum(statewide.transcribed_units) + ' (avg ' + fmtNum(statewide.transcribed_units_avg) + '/college)\n'
            + '- Credit recs: ' + fmtNum(statewide.credit_recs) + ' (avg ' + fmtNum(statewide.credit_recs_avg) + '/college)\n'
            + '- Savings: ' + fmtDollar(statewide.savings) + ' (avg ' + fmtDollar(statewide.savings_avg) + '/college)\n\n';

        ['Leading', 'Advancing', 'Inactive'].forEach(function (t) {
            var b = tiers[t]; if (!b) return;
            benchHeader += '### ' + t + ' tier (' + b.count + ' colleges, per-college averages)\n'
                + '- Students: ' + fmtNum(b.students_avg) + ' | Veterans: ' + fmtNum(b.veterans_avg)
                + ' | Eligible units: ' + fmtNum(b.eligible_units_avg) + ' | Transcribed: ' + fmtNum(b.transcribed_units_avg)
                + ' | Credit recs: ' + fmtNum(b.credit_recs_avg) + ' | Trans rate: ' + fmtPct(b.trans_rate_avg)
                + ' | Savings: ' + fmtDollar(b.savings_avg) + '\n';
        });

        var collegeBlocks = sel.colleges.map(function (c) {
            var tierBucket = tiers[c.tier] || { students_avg: 0, transcribed_units_avg: 0, credit_recs_avg: 0, savings_avg: 0 };
            var vsTierStudents = tierBucket.students_avg ? (c.students / tierBucket.students_avg) : null;
            var vsTierTrans    = tierBucket.transcribed_units_avg ? (c.transcribed_units / tierBucket.transcribed_units_avg) : null;
            var disc = disciplinesFor(c.college);
            return '### ' + c.college + ' (' + (c.district || '') + ')\n'
                + '- Tier: ' + c.tier + '\n'
                + '- Students served: ' + fmtNum(c.students)
                    + (vsTierStudents != null ? ' (' + vsTierStudents.toFixed(2) + 'x ' + c.tier + '-tier avg)' : '') + '\n'
                + '- Population mix: ' + fmtNum(c.veterans) + ' veterans, ' + fmtNum(c.working_adults) + ' working adults, ' + fmtNum(c.apprentices) + ' apprentices\n'
                + '- Eligible units: ' + fmtNum(c.eligible_units) + ' | Transcribed: ' + fmtNum(c.transcribed_units)
                    + ' (trans rate ' + fmtPct(c.trans_rate) + ')'
                    + (vsTierTrans != null ? ', ' + vsTierTrans.toFixed(2) + 'x ' + c.tier + '-tier avg transcribed' : '') + '\n'
                + '- MAP Exhibits: ' + fmtNum(c.exhibits) + ' | Credit recs: ' + fmtNum(c.credit_recs) + ' | Disciplines covered: ' + fmtNum(c.disciplines) + '\n'
                + '- Estimated savings: ' + fmtDollar(c.savings) + ' | 20-yr impact: ' + fmtDollar(c.year_impact) + '\n'
                + '- Last activity: ' + (c.last_activity_days != null ? c.last_activity_days + ' days ago' : 'unknown') + '\n'
                + (disc ? '- Discipline detail: ' + disc + '\n' : '')
                + oppBlock(c, extra);
        }).join('\n');
        var notes = (extra && extra.notes) || [];

        var prompt = '';
        if (kb) {
            prompt += '# CPL Knowledge Base (authoritative context)\n\n' + kb + '\n\n---\n\n';
        }
        var isSingle = sel.colleges.length === 1;
        var docTitle = reportTitle(sel);
        var titleSpec = isSingle
            ? 'The Word document is already titled "' + docTitle + '". Do not repeat the title. Start directly with the `## Executive Summary` section.'
            : 'The Word document is already titled "' + docTitle + '". Do not repeat the title. Start with a short group-level `## Executive Summary`, then give each college its own `##` subsection titled "[College Name]".';

        prompt += '# College-Level CPL Update Brief\n\n'
            + '## Audience\n' + (sel.audience.guide || '') + '\n\n'
            + benchHeader + '\n'
            + '## Selected Colleges (' + sel.colleges.length + (sel.group ? ', ' + sel.group : '') + ')\n' + collegeBlocks + '\n\n'
            + (notes.length ? '## Sources not available\n' + notes.map(function (n) { return '- ' + n; }).join('\n') + '\n\n' : '')
            + '## Instructions\n'
            + 'Write a concise **CPL Update** the MAP team can send to the college(s). The reader is a busy college leader. Credit what the college has done, then show the specific work in front of it: the credit it could adopt now, the recommended credentials it could add, and the Veteran Sprint goals it has not met yet. Every opportunity names a real occupation, exhibit, credential or course from the data above.\n\n'
            + '**Tone and framing rules (apply throughout):**\n'
            + '- CPL is a new endeavor for most California community colleges. Thank the college for its work. Never imply that a college is negligent, behind or failing.\n'
            + '- Present each gap as work the college can take up, with the student benefit and the funding it counts toward.\n'
            + '- The stars are an internal team measure: describe the goals met and the next goal, never a star count, a rank or a comparison with a named college.\n'
            + '- Say each fact once.\n\n'
            + titleSpec + '\n\n'
            + 'Structure (use `##` for these section headers):\n'
            + '1. **Executive Summary**: one or two short paragraphs: the headline achievement and the single most useful next step.\n'
            + '2. **What the College Has Done**: 3-5 bullets, each citing a real number (students served, units transcribed, credit delivered, exhibits, disciplines).\n'
            + '3. **Credit Ready to Adopt**: the top adopt-now occupations and recommended credentials, each with its exhibit or credential and the college\'s matching course. Say that the college adopts them in MAP, and that CPL Pathways shows each one with a Could Adopt or Request Adopt link. Leave the section out when the data holds none.\n'
            + '4. **Veteran Sprint Goals**: what is met, and for each goal not yet met, where the college stands and the one action that moves it (upload JSTs for its veterans, set basic training to award course credit by default, transcribe the credit students have applied for).\n'
            + '5. **Next Steps**: 2-4 concrete actions, in order, each with who usually does it (articulation officer, CPL coordinator, veterans resource center, admissions and records).\n\n'
            + 'Hard constraints:\n'
            + '- Target **600-1,000 words** for one college; for several, keep each college to about 250 words and put Next Steps once at the end.\n'
            + '- Use bullets for sections 2 and 3. Use short paragraphs elsewhere.\n'
            + '- Use only the numbers, titles and courses given above.';
        return prompt;
    }

    // ── The system prompt and the call, through the writer ──
    // This generator's role line, then the writer's shared rules (the voice; the words: American
    // spelling, the naming rule, the banned business words, the funding vocabulary), then its own
    // facts rule. The user prompt (buildPrompt) carries the KB excerpt, the audience, the
    // benchmarks, the colleges and the update's structure.
    function buildSystem() {
        return W.system({
            role: 'You write a CPL Update about one or more California community colleges for the MAP team of the '
                + 'CPL Initiative, who read it, edit it and send it to the college\'s leaders.',
            extra: ['Facts: use only the numbers provided. Do not invent metrics, dates or names.']
        });
    }
    // The one model and the proxy call are the writer's.
    async function callClaude(prompt) {
        var r = await W.draft(prompt, { system: buildSystem(), maxTokens: 4096 });
        return r.text;
    }

    // ── .docx builder (matches the project report styling) ──
    function buildDocx(narrative, audience, colleges, group) {
        var D = window.docx;
        if (!D) { alert('docx library not loaded'); return null; }
        var children = [];
        var today = new Date().toISOString().slice(0, 10);
        var collegeCount = colleges.length;
        var docTitle = reportTitle({ colleges: colleges, group: group });

        children.push(new D.Paragraph({
            children: [new D.TextRun({ text: docTitle, bold: true, size: 36, color: '0A2240', font: 'Calibri' })],
            spacing: { after: 100 },
        }));
        children.push(new D.Paragraph({
            children: [new D.TextRun({
                text: 'Prepared for: ' + audience.label + '  |  Colleges covered: ' + collegeCount + '  |  Generated: ' + today,
                size: 20, color: '666666', font: 'Calibri', italics: true,
            })],
            spacing: { after: 300 },
        }));
        children.push(new D.Paragraph({
            children: [],
            border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: 'C9A84C' } },
            spacing: { after: 200 },
        }));

        function buildInlineRuns(text) {
            var parts = text.split(/(\*\*[^*]+\*\*)/g);
            return parts.map(function (part) {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return new D.TextRun({ text: part.slice(2, -2), bold: true, size: 22, font: 'Calibri' });
                }
                return new D.TextRun({ text: part, size: 22, font: 'Calibri' });
            });
        }

        narrative.split('\n').forEach(function (line) {
            var t = line.trim();
            if (!t) { children.push(new D.Paragraph({ children: [], spacing: { after: 100 } })); return; }
            // Skip any stray top-level `# Title` heading (the doc already has its own title).
            if (/^#\s+/.test(t) && !/^#{2,}\s+/.test(t)) { return; }
            if (t.startsWith('## ')) {
                children.push(new D.Paragraph({
                    children: [new D.TextRun({ text: t.replace(/^##\s*/, ''), bold: true, size: 26, color: '0A2240', font: 'Calibri' })],
                    spacing: { before: 300, after: 100 },
                })); return;
            }
            if (t.startsWith('### ')) {
                children.push(new D.Paragraph({
                    children: [new D.TextRun({ text: t.replace(/^###\s*/, ''), bold: true, size: 22, color: '163A5F', font: 'Calibri' })],
                    spacing: { before: 200, after: 80 },
                })); return;
            }
            var bulletMatch = t.match(/^[-*]\s+(.+)$/);
            if (bulletMatch) {
                children.push(new D.Paragraph({
                    children: buildInlineRuns(bulletMatch[1]),
                    bullet: { level: 0 },
                    spacing: { after: 80 },
                })); return;
            }
            children.push(new D.Paragraph({ children: buildInlineRuns(t), spacing: { after: 120 } }));
        });

        return new D.Document({
            sections: [{ properties: { page: { margin: { top: 1000, right: 1000, bottom: 1000, left: 1000 } } }, children: children }],
        });
    }

    // ── The Library copy (asked in session, 2026-12-17) ──
    // "file a copy of the report in the team library in view format so the team could just give a link to it rather
    // than a word doc alone." The Library tab stays the only writer to cpl_library: this hands the finished .docx to
    // its Start a New Document box (window.CPL_LIBRARY_HANDOFF, read once and cleared by library.js), opens the tab,
    // and the person presses Start there. Ticking Keep the document's words as written makes the Library's view of it.
    function fileInLibrary(blob, fileName, title) {
        var file;
        try { file = new File([blob], fileName, { type: blob.type }); }
        catch (e) { file = blob; file.name = fileName; }
        window.CPL_LIBRARY_HANDOFF = { file: file, title: title,
            note: 'The report "' + title + '" is ready to file. Press Start, tick Keep the document\'s words as written, then Make the draft. The piece\'s page is the link to share.' };
        closeModal();
        if (window.CPL_TABS && typeof window.CPL_TABS.navigate === 'function') window.CPL_TABS.navigate('library');
        else window.location.hash = '#library';
        // Already on the Library (its activate ran before the hand-off): take it now.
        if (window.CPL_LIBRARY && typeof window.CPL_LIBRARY.takeHandoff === 'function') window.CPL_LIBRARY.takeHandoff();
    }

    // ── Main flow ──
    async function generateReport() {
        var sel = getSelected();
        if (!sel.colleges.length) { setStatus('Pick at least one college first.', 'err'); return; }
        if (!sel.word && !sel.library) { setStatus('Tick a Word document, a Library copy, or both.', 'err'); return; }
        if (!W.proxyUrl()) { setStatus('The report service is not set up on this page. Ask the MAP team lead.', 'err'); return; }

        var gos = Array.prototype.slice.call(document.querySelectorAll('#collegeReportModal [data-crpt-go]'));
        gos.forEach(function (b) { b.disabled = true; });
        var done = function () { gos.forEach(function (b) { b.disabled = false; }); };
        showProgress('Reading what each college could work on…');
        setStatus('Reading benchmarks and opportunities for ' + sel.colleges.length + (sel.colleges.length === 1 ? ' college' : ' colleges') + '…');

        try {
            var bench = computeBenchmarks();
            var extra = await gatherOpportunities(sel.colleges, function (w) { setProgress(6, w); });
            setProgress(12, 'Building the request…');
            var prompt = buildPrompt(sel, bench, extra);
            setProgress(15, 'Writing the report (15-60 seconds)…');
            setStatus('Writing the report. This takes 15-60 seconds.');
            var tauMs = Math.min(60000, 20000 + sel.colleges.length * 4000);
            startCreep(15, 85, tauMs, 'Writing the report (15-60 seconds)…');
            var narrative = await callClaude(prompt);
            stopCreep();
            setProgress(88, 'Building the document…');
            ensureDocxLib(async function () {
                try {
                    var doc = buildDocx(narrative, sel.audience, sel.colleges, sel.group);
                    var blob = await window.docx.Packer.toBlob(doc);
                    var title = reportTitle(sel);
                    var dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                    var fileName = dateCode + '_' + title.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '.docx';
                    if (sel.word) {
                        var a = document.createElement('a');
                        a.href = URL.createObjectURL(blob);
                        a.download = fileName;
                        document.body.appendChild(a); a.click(); document.body.removeChild(a);
                    }
                    setProgress(100, 'Done');
                    setStatus(sel.word ? 'The Word document is downloaded as ' + fileName + '.' : 'The report is ready.');
                    setTimeout(hideProgress, 900);
                    done();
                    if (sel.library) fileInLibrary(blob, fileName, title);
                } catch (e) {
                    hideProgress();
                    setStatus('The document could not be built: ' + e.message, 'err');
                    done();
                }
            });
        } catch (err) {
            hideProgress();
            setStatus('The report could not be written: ' + err.message, 'err');
            done();
        }
    }

    // Expose for college_activity.js
    window.openCollegeReportModal = openModal;
    window.CPL_COLLEGE_REPORT = { buildPrompt: buildPrompt, buildSystem: buildSystem, AUDIENCES: AUDIENCES,
        reportTitle: reportTitle, recsFor: recsFor, oppsFor: oppsFor, swpGroups: swpGroups, ascccGroups: ascccGroups,
        normName: normName, open: openModal, gatherOpportunities: gatherOpportunities };
})();
