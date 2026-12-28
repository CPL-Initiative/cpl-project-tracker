/*
 * CPL Dashboard — Quick-start chat (Tier A routing + Tier B filter hints)
 *
 * Lightweight banner at the top of every tab: "What are you working on today?"
 * Sends the user's prompt to Claude through the one writer module (cpl_writer.js,
 * window.CPL_WRITER: the drafting proxy and the naming words), gets back a
 * structured JSON {tab, message, filter_hint?}, and:
 *   1. stashes filter_hint into sessionStorage[`cpl_qs_hint_<tab>`] AND
 *      dispatches a `cpl-qs-hint` window event (already-mounted tabs react
 *      immediately; the sessionStorage copy survives the hashchange in case
 *      the destination tab's listener is installed late);
 *   2. sets location.hash so the existing tab-router (CPL_Dashboard.html ~13291)
 *      navigates the user to the right pane.
 *
 * filter_hint vocabulary is enumerated in the system prompt so the model
 * emits the exact enum strings the target tabs accept (avoids mismatch).
 * Each target tab does its own applyHint() — see HINT_VOCAB below for the
 * authoritative key/value list.
 *
 * Sidebar/tabs stay intact; this is a quick-start affordance, not a replacement.
 */
(function () {
  'use strict';

  // ── Config ──
  // Routing is a 1-of-N classification, so it keeps Haiku by design and passes it to the
  // writer's draft() as an override (Sheet 118 ruling 5); every other surface takes the
  // writer's one model.
  var ROUTING_MODEL = 'claude-haiku-4-5-20251001';
  var MAX_TOKENS = 256;                     // routing JSON is small
  var STORAGE_KEY = 'cpl_quickstart_last';  // last user input (for /reuse niceties)
  // The one sentence the box shows when neither the router nor its directory finds a place.
  var NO_PLACE = 'No page matches that yet. Try a tab or project name, or sign in to ask in your own words.';

  // Tabs known to the router — keep in sync with VALID_TABS in CPL_Dashboard.html (~line 13091).
  var TABS = [
    {hash: 'dashboard',            label: 'Dashboard',                desc: 'KPI metrics + CPL Analytics overview, plus teaser cards linking to the other tabs. (The CPL projects grid + workplan activity metrics moved to the Activities & Projects tab in PR #206.)'},
    {hash: 'activities-projects',  label: 'Activities',    desc: 'Workplan activities AND their projects (named projects + initiatives like Apprenticeship, AI in CPL, etc.) + workplan activity metrics. Use filter_hint.scroll_to for one named project, or search to filter the grid.'},
    {hash: 'workplan-goals',       label: 'Annual Workplan Goals',    desc: 'Five-year CPL goals with annual progress'},
    {hash: 'budget',               label: 'Budget',                   desc: 'CPL budget and expenditure plan'},
    {hash: 'vision-2030',          label: 'Vision 2030',              desc: 'Alignment cards showing CPL contribution to Vision 2030'},
    {hash: 'coci-lookup',          label: 'Courses and Programs',     desc: 'Every local course and the Common Course Reference identity it sits under (CCN-ID / C-ID / M-ID), with its common subject; colleges\' programs too'},
    {hash: 'commons',              label: 'CPL Commons',                    desc: 'College Collections: every common list COBI keeps (programs, subjects, courses, exhibits, credit recommendations, credentials, skills), what waits on each, and AI Assist'},
    // A list in the Commons has an address of its own, and takes its words or its filter there (addressOf).
    {hash: 'commons/lists/subjects',    label: 'Common Subjects',  meta: 'List in the Commons', desc: 'The common subjects, their codes and disciplines, and the local subject codes under each'},
    {hash: 'commons/lists/exhibits',    label: 'Common Exhibits',  meta: 'List in the Commons', desc: 'The common exhibit titles, each with its issuing agency and the MAP titles under it, and the ones that wait for a title or an issuer. It took the place of the Common Exhibit Reference tab'},
    {hash: 'commons/lists/credentials', label: 'Credentials',      meta: 'List in the Commons', desc: 'Industry certifications and other credentials, who issues them, and which are in MAP'},
    {hash: 'exhibit-adoption',     label: 'Exhibit Adoption',     desc: 'Statewide CPL exhibit adoption & credit recommendations by unified credential identity'},
    {hash: 'pipeline',             label: 'Pipeline',                 desc: 'Data pipeline reference / methodology'},
    {hash: 'letters',              label: 'Letters, Memos & Reports', desc: 'Every communication the Initiative sends: email, CO memo, MAP Team note, report, flyer; recipients by MAP roster role, figures from the daily feeds, Claude drafts on request (team phrase)'},
    // Not a tab since S398: "chatbot" (the retired CPL Assistant tab's key, kept
    // so the router's vocabulary does not change) opens Sierra AI over the
    // current tab — see navigateTo().
    {hash: 'chatbot',              label: 'Sierra AI',                meta: 'Opens here', desc: 'Sierra AI, the conversational RAG assistant — ask CPL questions; answers from the knowledge base, live dashboard metrics, and statewide exhibits. Opens over the current tab. Route here for open-ended "ask"/"chat"/"what is" questions.'},
  ];
  var SIERRA_HASH = 'chatbot';

  var VALID_HASHES = TABS.map(function (t) { return t.hash; });

  // ── Filter-hint vocabulary ──
  // For each tab that supports a filter pre-pop, lists the valid hint keys
  // and the EXACT enum strings the tab's applyHint() accepts. The system
  // prompt enumerates these to the model so it doesn't hallucinate values
  // (e.g. "unclassified" vs "unclassified_in_map"). Tabs silently ignore
  // unknown keys/values, so adding entries here is safe; removing them is
  // the only thing to be careful about.
  var HINT_VOCAB = {
    'activities-projects': {
      // Direct-jump to a specific project card. Use this when the user
      // names a project (e.g. "Apprenticeship Sprint", "MAP Platform
      // Development") — must be an EXACT project name from CPL_DATA.
      // Bypasses the search filter, scrolls to + briefly highlights the
      // matching card. Preferred over `search` when the user is asking
      // for ONE specific project.
      scroll_to: '<exact project name, e.g. "Apprenticeship Sprint">',
      // Free-text search against the projects grid (matches project titles +
      // activity names). Use this when the user describes a THEME rather
      // than a specific project — e.g. "AI work" or "Veterans-related
      // projects" — so the grid filters but doesn't single out one card.
      // (The Activity/Goal/Status dropdowns were removed from the slim
      // actions bar in Session 97 — search + scroll_to are the levers now.)
      search: '<free-form search string, e.g. "AI", "Veterans", "Activity 3">',
    },
    'coci-lookup': {
      // The Courses List's job filters (coci_lookup.js JOB_FILTERS); the route opens #coci-lookup/list/<job>.
      job: ['doubt', 'stray', 'nodesc', 'units', 'seedless', 'title', 'outlier', 'words', 'generic', 'span', 'collision'],
      // Handed over as sessionStorage.cpl_coci_focus, the List's one-time find box. Use job or search, never both.
      search: '<free-form search string, e.g. a course title or number>',
    },
    // A Commons list opens on its address: one of its own filters, or words in its Find box. Use filter or search, never both.
    'commons/lists/subjects': { search: '<free-form search string, e.g. a subject or its code>' },
    'commons/lists/exhibits': {
      filter: ['titles', 'noagency', 'statewide', 'flagged', 'low', 'spacing'],
      search: '<free-form search string, e.g. an exhibit title or an issuing agency>',
    },
    'commons/lists/credentials': { search: '<free-form search string, e.g. a credential or its issuer>' },
  };

  function buildHintVocabBlock() {
    var lines = [];
    Object.keys(HINT_VOCAB).forEach(function (tab) {
      lines.push('  ' + tab + ':');
      var vocab = HINT_VOCAB[tab];
      Object.keys(vocab).forEach(function (key) {
        var v = vocab[key];
        var rendered;
        if (Array.isArray(v)) {
          rendered = v.map(function (x) { return JSON.stringify(x); }).join(' | ');
        } else {
          rendered = v;
        }
        lines.push('    ' + key + ': ' + rendered);
      });
    });
    return lines.join('\n');
  }

  function buildSystemPrompt() {
    var tabLines = TABS.map(function (t) {
      return '- ' + t.hash + ': ' + t.label + ' — ' + t.desc;
    }).join('\n');
    return [
      'You are a routing assistant for the California Community Colleges CPL Initiative dashboard.',
      'The dashboard has these tabs:',
      '',
      tabLines,
      '',
      'When the user describes what they want to do today, output ONLY a JSON object with these keys:',
      '  "tab": one of the hash values above (REQUIRED)',
      '  "message": a friendly one-sentence confirmation (REQUIRED, ≤25 words)',
      '  "filter_hint": an object with one or more pre-pop filter values for the destination tab (OPTIONAL; omit if not relevant)',
      '',
      'If the user\'s intent is ambiguous, pick the closest match and make the message briefly explain why.',
      'If the user just asks a general question or wants to explore, route to "dashboard".',
      'If the user asks about CPL exhibits, exhibit titles or issuing agencies → "commons/lists/exhibits".',
      'If the user asks about credentials, certifications or industry certs → "commons/lists/credentials".',
      'If the user asks about courses, programs, course identities, the Common Course Reference (CCR), C-ID / M-ID / CCN → "coci-lookup".',
      'If the user asks about discipline codes or subject abbreviations → "commons/lists/subjects".',
      '',
      'filter_hint vocabulary — only these keys are recognized, and only the listed values per key. Use the EXACT strings shown; multiple keys may be combined in one object. Other tabs (dashboard / workplan-goals / budget / vision-2030 / pipeline / letters) accept no filter_hint — omit it.',
      '',
      buildHintVocabBlock(),
      '',
      'Examples:',
      '  "apprenticeship sprint" → {"tab":"activities-projects","filter_hint":{"scroll_to":"Apprenticeship Sprint"},"message":"Jumping to the Apprenticeship Sprint project."}',
      '  "show me Activity 3 projects" → {"tab":"activities-projects","filter_hint":{"search":"Activity 3"},"message":"Opening Activities filtered to Activity 3."}',
      '  "AI in CPL" → {"tab":"activities-projects","filter_hint":{"search":"AI"},"message":"Opening Activities filtered to AI-related projects."}',
      '  "exhibits waiting for a title" → {"tab":"commons/lists/exhibits","filter_hint":{"filter":"titles"},"message":"Opening Common Exhibits on the ones waiting for a title."}',
      '  "find Adobe credentials" → {"tab":"commons/lists/credentials","filter_hint":{"search":"Adobe"},"message":"Opening Credentials filtered to Adobe."}',
      '  "find welding courses" → {"tab":"coci-lookup","filter_hint":{"search":"welding"},"message":"Opening the Courses List filtered to welding."}',
      '  "common courses with no description" → {"tab":"coci-lookup","filter_hint":{"job":"nodesc"},"message":"Opening the Courses List on courses with no catalog description."}',
      '  "subjects needing review" → {"tab":"commons/lists/subjects","message":"Opening Common Subjects in the Commons."}',
      '  "show me the budget" → {"tab":"budget","message":"Opening the Budget tab."}',
      '  "draft a letter to the CEOs" → {"tab":"letters","message":"Opening Letters, Memos & Reports."}',
      '',
      'Only include filter_hint when the user clearly indicates a specific filter intent. When in doubt, omit it.',
      'Respond with the JSON object only — no preamble, no code fences.',
    ].join('\n');
  }

  function extractJson(text) {
    if (!text) return null;
    // Strip code fences if present (Claude sometimes wraps JSON in ```json…```)
    var stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try { return JSON.parse(stripped); } catch (e) { /* fall through */ }
    // Last-resort: find the first { … } substring
    var m = stripped.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch (e2) { return null; }
    }
    return null;
  }

  // ── Hint plumbing ──
  // Tabs read their hint at init via window.CPL_QS.consume(tabHash) AND
  // subscribe to the 'cpl-qs-hint' window event so a re-route after they're
  // already mounted still pre-pops filters. consume() is one-shot — clearing
  // sessionStorage means a refresh doesn't keep re-applying a stale hint.
  function stashAndDispatch(tab, hint) {
    if (!hint || typeof hint !== 'object' || isList(tab)) return;   // a Commons list reads both from its address
    // The Courses List reads its words from one key every tab shares, and a job from its address (addressOf), so
    // neither is stashed as a hint; a job wins over words. The event tells a List already open.
    if (tab === COURSES_HASH) {
      if (typeof hint.search !== 'string' || !hint.search.trim() || courseJob(hint)) return;
      try { sessionStorage.setItem('cpl_coci_focus', hint.search.trim()); } catch (e) { return; }
    } else try { sessionStorage.setItem('cpl_qs_hint_' + tab, JSON.stringify(hint)); }
    catch (e) { /* private mode — event still fires */ }
    try {
      window.dispatchEvent(new CustomEvent('cpl-qs-hint', { detail: { tab: tab, hint: hint } }));
    } catch (e) { /* CustomEvent unavailable — extremely old browser; skip */ }
  }
  var COURSES_HASH = 'coci-lookup';
  function courseJob(hint) {
    var j = hint && hint.job;
    return typeof j === 'string' && HINT_VOCAB[COURSES_HASH].job.indexOf(j) !== -1 ? j : '';
  }
  function isList(tab) { return String(tab).indexOf('commons/lists/') === 0; }
  // The address a route opens: a Courses List job has its own, and so has a Commons list's filter or its words; every
  // other tab opens on its hash.
  function addressOf(tab, hint) {
    if (isList(tab)) {
      var h = hint || {}, own = (HINT_VOCAB[tab] || {}).filter || [], words = typeof h.search === 'string' ? h.search.trim() : '';
      return own.indexOf(h.filter) !== -1 ? tab + '/' + h.filter : words ? tab + '/' + encodeURIComponent(words) : tab;
    }
    var j = tab === COURSES_HASH ? courseJob(hint) : '';
    return j ? COURSES_HASH + '/list/' + j : tab;
  }
  function consumeHint(tab) {
    var k = 'cpl_qs_hint_' + tab;
    try {
      var raw = sessionStorage.getItem(k);
      if (!raw) return null;
      sessionStorage.removeItem(k);
      return JSON.parse(raw);
    } catch (e) { return null; }
  }
  window.CPL_QS = {
    consume: consumeHint,
    // Exposed for tab-internal applyHint() functions that want to validate
    // hint keys/values against the same vocabulary the router was told about.
    vocab: HINT_VOCAB,
    addressOf: addressOf,
  };

  // The router's system prompt: a role line, the writer's spelling and naming words (its
  // message is shown to the reader), then the routing table and return format. The voice,
  // business and funding words are left out: the answer is a JSON route.
  function routingSystem() {
    var W = window.CPL_WRITER;
    return W.system({
      role: 'You route a COBI user to the tab that fits what they are working on.',
      omit: ['HOUSE_VOICE', 'BUSINESS_WORDS', 'FUNDING_WORDS'],
      extra: [buildSystemPrompt()]
    });
  }
  async function askClaude(userPrompt) {
    var W = window.CPL_WRITER;
    if (!W) throw new Error('The writer module is not loaded on this page.');
    var r = await W.draft(userPrompt, { system: routingSystem(), model: ROUTING_MODEL, maxTokens: MAX_TOKENS });
    var parsed = extractJson(r.text);
    if (!parsed || !parsed.tab) {
      throw new Error('Could not parse routing JSON from response.');
    }
    if (VALID_HASHES.indexOf(parsed.tab) === -1) {
      throw new Error('Routing returned unknown tab: ' + parsed.tab);
    }
    // filter_hint is optional. If present and not a plain object, drop it
    // (don't fail the route — the tab still opens; just no pre-pop).
    if (parsed.filter_hint && (typeof parsed.filter_hint !== 'object' || Array.isArray(parsed.filter_hint))) {
      parsed.filter_hint = null;
    }
    return parsed; // {tab, message, filter_hint?}
  }

  // ── DOM ──
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (k === 'style') {
          for (var s in attrs.style) n.style[s] = attrs.style[s];
        } else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') {
          n.addEventListener(k.slice(2), attrs[k]);
        } else if (k === 'className') {
          n.className = attrs[k];
        } else {
          n.setAttribute(k, attrs[k]);
        }
      }
    }
    if (kids) {
      if (!Array.isArray(kids)) kids = [kids];
      kids.forEach(function (c) {
        if (typeof c === 'string') n.appendChild(document.createTextNode(c));
        else if (c instanceof Node) n.appendChild(c);
      });
    }
    return n;
  }

  // Build the typeahead directory from CPL_DATA — list of {kind, label, meta, hint}.
  // hint is what we pass to navigateTo(): {tab: <hash>, filter_hint?: {...}}.
  // Projects: kind='project', activities-projects tab + scroll_to filter_hint (Part 2).
  // Tabs:    kind='tab', no filter_hint, just direct navigation.
  function buildSuggestionDirectory() {
    var entries = [];
    var projects = (window.CPL_DATA && window.CPL_DATA.projects) || [];
    projects.forEach(function (p) {
      if (!p || !p.name) return;
      entries.push({
        kind: 'project',
        label: p.name,
        meta: p.activity ? String(p.activity).replace(/^Activity\s+/i, 'A') : '',
        hint: {tab: 'activities-projects', filter_hint: {scroll_to: p.name}},
        // Searchable text includes id (e.g. "4.1.2") so curators can find by code.
        searchable: ((p.id || '') + ' ' + p.name + ' ' + (p.activity || '')).toLowerCase(),
      });
    });
    // Surface the tabs themselves too — typing "budget" or "letters" should
    // suggest the destination tab as a quick-jump option.
    TABS.forEach(function (t) {
      entries.push({
        kind: 'tab',
        label: t.label,
        meta: t.meta || 'Tab',
        hint: {tab: t.hash},
        searchable: (t.hash + ' ' + t.label + ' ' + (t.desc || '')).toLowerCase(),
      });
    });
    return entries;
  }

  function matchSuggestions(directory, q, limit) {
    if (!q || q.length < 2) return [];
    var needle = q.toLowerCase();
    // Project/tab name prefix-match beats contains-match, so a typo like
    // "appren" surfaces "Apprenticeship Sprint" above projects that merely
    // mention apprentices in their description.
    var prefix = [], contains = [];
    directory.forEach(function (e) {
      var labelLower = e.label.toLowerCase();
      if (labelLower.indexOf(needle) === 0) prefix.push(e);
      else if (e.searchable.indexOf(needle) !== -1) contains.push(e);
    });
    return prefix.concat(contains).slice(0, limit || 6);
  }

  function buildWidget() {
    var wrap = el('div', {id: 'qs-chat', className: 'qs-chat'});

    var row = el('div', {className: 'qs-row'});
    // Label sits INLINE with the input now (Session 68 — the search lives in the
    // masthead's center slot, one line: "Where To?" + box + Go).
    var label = el('label', {className: 'qs-label', 'for': 'qs-input'}, '✨ Where To?');
    row.appendChild(label);
    var inputBox = el('div', {className: 'qs-suggest', style: {flex: '1 1 auto', minWidth: '0', position: 'relative'}});
    var input = el('input', {
      type: 'text',
      id: 'qs-input',
      className: 'qs-input',
      placeholder: 'e.g. apprenticeship sprint, budget, review credentials…',
      autocomplete: 'off',
      maxlength: '500',
    });
    var suggestList = el('div', {id: 'qs-suggest-list', className: 'qs-suggest-list', role: 'listbox'});
    inputBox.appendChild(input);
    inputBox.appendChild(suggestList);
    // No Go button — Enter submits (Sam, 2026-07-14: "don't folks know to hit
    // enter"). The input-disable-during-lookup UX is kept on the input alone.
    row.appendChild(inputBox);
    wrap.appendChild(row);

    var status = el('div', {className: 'qs-status', id: 'qs-status', 'aria-live': 'polite'});
    wrap.appendChild(status);

    // Suggestion-dropdown state — directory + selected-index for keyboard nav.
    var directory = buildSuggestionDirectory();
    var activeSuggestions = [];
    var activeIdx = -1;

    function closeSuggest() {
      suggestList.classList.remove('qs-open');
      suggestList.innerHTML = '';
      activeSuggestions = [];
      activeIdx = -1;
    }
    // COBI's front (cobi_front.js) adds every view and every college to what the box offers, and says what a pick
    // opens. Without it, the list is the directory's own, as before.
    function withMore(q, list) {
      return typeof window.CPL_QS_MORE === 'function' ? window.CPL_QS_MORE(q, list) : list;
    }
    function refreshSuggest() {
      var q = (input.value || '').trim();
      showSuggestions(withMore(q, matchSuggestions(directory, q, 6)));
    }
    function showSuggestions(list) {
      activeSuggestions = list || [];
      if (!activeSuggestions.length) { closeSuggest(); return; }
      suggestList.innerHTML = '';
      activeSuggestions.forEach(function (s, i) {
        var item = el('div', {className: 'qs-suggest-item', role: 'option', 'data-idx': String(i)});
        item.appendChild(el('span', {className: 'qs-suggest-name'}, s.label));
        if (s.meta) item.appendChild(el('span', {className: 'qs-suggest-meta'}, s.meta));
        item.addEventListener('mousedown', function (ev) {
          // mousedown not click — click fires after blur, which would close
          // the dropdown before the handler runs.
          ev.preventDefault();
          pick(i);
        });
        suggestList.appendChild(item);
      });
      activeIdx = -1;
      suggestList.classList.add('qs-open');
    }
    function setActive(idx) {
      var items = suggestList.querySelectorAll('.qs-suggest-item');
      items.forEach(function (it, i) { it.classList.toggle('qs-active', i === idx); });
      activeIdx = idx;
      if (idx >= 0 && items[idx]) items[idx].scrollIntoView({block: 'nearest'});
    }
    function pick(i) {
      var s = activeSuggestions[i];
      if (!s) return;
      closeSuggest();
      if (typeof s.open === 'function') { input.value = ''; setStatus(''); s.open(); return; }
      input.value = s.label;
      try { sessionStorage.setItem(STORAGE_KEY, s.label); } catch (e) { /* ignore */ }
      setStatus('Jumping to ' + s.label + '…', 'ok');
      // Direct-jump — bypass the AI router. The router is for fuzzy intent;
      // suggestions are exact picks.
      setTimeout(function () {
        if (s.hint.filter_hint) stashAndDispatch(s.hint.tab, s.hint.filter_hint);
        navigateTo(s.hint.tab, null, input);
        resetBox();
      }, 200);
    }

    // Clear the box after a successful jump so Where To is a clean slate for
    // the next use (Sam, 2026-07-03: "works but doesn't reset after the first
    // use"). The status message lingers briefly, then clears too.
    var _statusClearTimer = null;
    function resetBox() {
      input.value = '';
      closeSuggest();
      input.focus();
      if (_statusClearTimer) clearTimeout(_statusClearTimer);
      _statusClearTimer = setTimeout(function () { setStatus(''); }, 2500);
    }

    // Quick-search always opens blank — no pre-fill from a previous visit — so
    // the box is a clean slate every time the dashboard loads. (STORAGE_KEY is
    // still written on submit for potential future reuse, just not read back.)

    function setStatus(text, kind) {
      status.textContent = text || '';
      status.className = 'qs-status' + (kind ? ' qs-status-' + kind : '');
    }

    async function submit() {
      var q = (input.value || '').trim();
      if (!q) { input.focus(); return; }
      try { sessionStorage.setItem(STORAGE_KEY, q); } catch (e) { /* ignore */ }

      input.disabled = true;
      setStatus('Thinking…', 'pending');
      try {
        var routed = await askClaude(q);
        setStatus(routed.message || ('Going to ' + routed.tab + '…'), 'ok');
        // Brief pause so the user sees the confirmation before the tab swaps.
        setTimeout(function () {
          // Stash + dispatch the filter hint BEFORE navigating, so the
          // destination tab can apply it whether it picks up via the event
          // (already-mounted case) or consumes the sessionStorage value
          // (cold-load case after a refresh on a deep link).
          if (routed.filter_hint) stashAndDispatch(routed.tab, routed.filter_hint);
          navigateTo(addressOf(routed.tab, routed.filter_hint), q, input);
          input.disabled = false;
          resetBox();
        }, 350);
      } catch (e) {
        // Signed out, the drafting proxy refuses (Sam's Commons review, 2026-12-02: a red proxy error showed). The
        // box answers from its own directory instead, or in one plain sentence; no error text and no red.
        input.disabled = false;
        var hits = withMore(q, localMatches(q));
        if (hits.length) {
          showSuggestions(hits);
          setStatus('Pick one of these places.', '');
        } else {
          setStatus(NO_PLACE, '');
        }
      }
    }
    // The directory's own answer to a typed request: the whole phrase first; else the places whose name or description
    // hold the most of its words (three letters or more, less the asking words), a word in the name counting twice.
    var ASKING = {show: 1, the: 1, and: 1, for: 1, with: 1, what: 1, where: 1, find: 1, open: 1, take: 1, want: 1, need: 1, see: 1, about: 1, please: 1, can: 1, you: 1, our: 1};
    function localMatches(q) {
      var hits = matchSuggestions(directory, q, 6);
      if (hits.length) return hits;
      var words = String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 3 && !ASKING[w]; });
      if (!words.length) return [];
      return directory.map(function (e, i) {
        var label = e.label.toLowerCase(), score = 0;
        words.forEach(function (w) { score += label.indexOf(w) >= 0 ? 2 : e.searchable.indexOf(w) >= 0 ? 1 : 0; });
        return {e: e, score: score, i: i};
      }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score || a.i - b.i; })
        .slice(0, 6).map(function (x) { return x.e; });
    }

    input.addEventListener('input', refreshSuggest);
    input.addEventListener('focus', refreshSuggest);
    input.addEventListener('blur', function () {
      // Delay so a mousedown on a suggestion fires before the list closes.
      setTimeout(closeSuggest, 150);
    });

    input.addEventListener('keydown', function (ev) {
      // Keyboard navigation through the suggestion dropdown.
      if (suggestList.classList.contains('qs-open') && activeSuggestions.length) {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          setActive((activeIdx + 1) % activeSuggestions.length);
          return;
        }
        if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          setActive(activeIdx <= 0 ? activeSuggestions.length - 1 : activeIdx - 1);
          return;
        }
        if (ev.key === 'Escape') {
          closeSuggest();
          return;
        }
        if (ev.key === 'Enter' && activeIdx >= 0) {
          ev.preventDefault();
          pick(activeIdx);
          return;
        }
      }
      if (ev.key === 'Enter') {
        ev.preventDefault();
        // The words typed are in the first one's name (only the front marks an entry so): open it, with no need to ask.
        if (activeSuggestions.length && activeSuggestions[0].named) pick(0); else submit();
      }
    });

    return wrap;
  }

  // Sierra AI opens over the current tab (S398). A question the router sent
  // her way goes with her and is asked; a pick from the list just opens her.
  // `from` is the Where To? box, so focus comes back to it when she closes.
  function openSierra(question, from) {
    var C = window.CPL_CHAT;
    if (!C || typeof C.open !== 'function') return false;
    return C.open(question ? { question: question, send: true, from: from } : { from: from });
  }

  // Navigate to a tab. If the user is already on that tab, setting
  // location.hash to the same value is a no-op (no hashchange event fires),
  // so the user gets no visual feedback. Anchor the eye with a scroll-to-top
  // + a brief pulse on the matching nav button instead.
  function navigateTo(tabHash, question, from) {
    if (tabHash === SIERRA_HASH && openSierra(question, from)) return;
    var current = (location.hash || '').replace(/^#/, '');
    if (current === tabHash) {
      window.scrollTo({top: 0, behavior: 'smooth'});
      var navBtn = document.querySelector('nav.cpl-tabs button[data-tab="' + tabHash.split('/')[0] + '"]');
      if (navBtn) {
        navBtn.classList.remove('qs-pulse');     // restart animation if already mid-pulse
        void navBtn.offsetWidth;                 // force reflow
        navBtn.classList.add('qs-pulse');
        setTimeout(function () { navBtn.classList.remove('qs-pulse'); }, 1100);
      }
    } else {
      location.hash = tabHash;
      // Also scroll to top so the user lands on the section header, not where
      // they were scrolled on the previous tab.
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  }

  // Inject the sticky-chrome CSS once: PIN the quick-start bar at the top on
  // desktop, and offset the other viewport-level sticky elements (the left rail
  // + the Activities filter bar) by the bar's height so it never covers them.
  // The CCR/CER/CSR/exhibit table headers stick inside their own max-height
  // scroll wraps (not the viewport), so they're unaffected. Injected from JS so
  // one static file covers both HTMLs with no Rule-4 mirror.
  function ensureChromeCss() {
    if (document.getElementById('qs-chrome-css')) return;
    var st = document.createElement('style');
    st.id = 'qs-chrome-css';
    st.textContent =
      '#qs-chat{margin-bottom:0.5rem;}' +
      '@media (min-width:901px){' +
        '#qs-chat{position:sticky;top:0;z-index:150;margin-top:0;margin-bottom:0;' +
          'background:linear-gradient(180deg,rgba(227,179,65,0.13),rgba(227,179,65,0.05)),#fffdf6;' +
          'border-bottom:1px solid var(--border,#e6e0cf);box-shadow:0 3px 10px rgba(20,20,30,0.07);}' +
        '.cpl-sidebar{top:var(--qs-h,0px);min-height:calc(100vh - var(--qs-h,0px));max-height:calc(100vh - var(--qs-h,0px));}' +
        '.filter-bar{top:var(--qs-h,0px);}' +
      '}';
    document.head.appendChild(st);
  }

  // Publish the bar's height as --qs-h so the offset rules above tuck the rail +
  // filter bar right beneath it. Re-measure on resize (the bar can wrap narrow).
  function setQsHeight() {
    var w = document.getElementById('qs-chat');
    if (!w) return;
    var h = Math.round(w.getBoundingClientRect().height);
    if (h) document.documentElement.style.setProperty('--qs-h', h + 'px');
  }

  function mount() {
    if (document.getElementById('qs-chat')) return; // idempotent
    var widget = buildWidget();
    // Session 68 (Sam): the quick-start "Where To?" search now lives INSIDE the
    // masthead's center slot (#cobiQsSlot) as part of the consolidated single-row
    // header. cobi_brand.js carries the in-slot layout CSS; no separate sticky
    // bar / --qs-h sidebar offset is needed in this layout.
    var slot = document.getElementById('cobiQsSlot');
    if (slot) {
      slot.appendChild(widget);
      return;
    }
    // Fallback (older layouts without the center slot): the prior pinned bar
    // just below the header.
    ensureChromeCss();
    var header = document.querySelector('.header');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(widget, header.nextSibling);
    } else {
      var main = document.querySelector('main.cpl-main');
      if (main) {
        main.insertBefore(widget, main.firstChild);
      } else {
        var nav = document.querySelector('nav.cpl-tabs');
        if (nav && nav.parentNode) { nav.parentNode.insertBefore(widget, nav); }
        else { console.warn('[quickstart] no mount target (#cobiQsSlot / .header / main.cpl-main / nav.cpl-tabs)'); return; }
      }
    }
    (window.requestAnimationFrame || setTimeout)(setQsHeight);
    setTimeout(setQsHeight, 200);
    window.addEventListener('resize', setQsHeight);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
