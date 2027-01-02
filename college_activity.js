/* College Activity — Interactive Table
 *
 * Renders the 116-college tiered activity table with filters, sort, and exports.
 * Consumes data populated by excel_to_dashboard.py:
 *   window.COLLEGE_ACTIVITY_DATA      (array of per-college records)
 *   window.COLLEGE_DISCIPLINE_DETAIL  (per-college discipline breakdown)
 *
 * Template originally in CPL_Dashboard.html (commit 913afba). Externalized here
 * so the daily pipeline's render_college_activity_card() only needs to emit
 * the data blobs, preventing layout regressions.
 */
    (function() {
      // First Light tokens, so each ink follows COBI's theme (S352 UI pass). The literals they replace held their
      // light values in dark (#2C601A on the night ground, 2.22:1), and the amber (#FF9800) and the grays (#8A867E,
      // #D5D2CB) failed AA in light too. Amber takes the caution grade, --mustard-text.
      const GOLD = 'var(--mustard-text)', GREEN = 'var(--hunter)', AMBER = 'var(--mustard-text)', BLUE = 'var(--cobalt)', RED = 'var(--crimson)';
      const MUTED = 'var(--text-muted)';

      // Data embedded from Python
      const allData = window.COLLEGE_ACTIVITY_DATA || [];
      const collegeDisciplineDetail = window.COLLEGE_DISCIPLINE_DETAIL || {};
      // Vets (veterans reported to MIS) / JST (uploaded to MAP) + Veteran Star
      // (JST >= 75% of Vets). Present only once veteran_jst.json is published —
      // when absent the column hides + the star falls back to the criteria star.
      const hasJst = !!window.COLLEGE_HAS_JST;
      let filteredData = [...allData];
      let sortKey = 'students';
      let sortAsc = false;

      // No District column (Sam, 2026-12-16: "hide the district column to save space and since we can pick a
      // district from the filter"). The District filter and the export's District column stay. A page built before
      // that day still carries the header until the next dashboard run redraws the card, so it is removed here,
      // before the sort and the column-resize setup count the headers.
      Array.from(document.querySelectorAll('#collegeActivityTable thead th[data-sort="district"]')).forEach(th => th.remove());

      // Applied rate (Sam, 2026-12-16: "maybe in addition to trans rate, we need applied rate"). Applied units over
      // MAP's eligible units for the college's students, both from the same nightly row
      // (map_dash_student_totals_daily, baked in as map_applied_units and map_eligible_units by
      // excel_to_dashboard.py). A row without them has no rate: it shows a dash, never 0%. The column and the
      // Next step filter are drawn only once the data carries the units for at least one college.
      function appliedRate(row) {
        const e = row.map_eligible_units, a = row.map_applied_units;
        if (typeof e !== 'number' || !(e > 0) || typeof a !== 'number' || a < 0) return null;
        return a / e * 100;
      }
      const hasApplied = allData.some(r => appliedRate(r) != null);
      const APPLIED_RATE_HEAD = 'Applied rate: the units a college has applied, out of the units MAP counts its students as eligible for. '
        + 'A low rate means credit on file that no articulation has reached yet.';
      (function appliedRateColumnHead() {
        const head = document.querySelector('#collegeActivityTable thead tr');
        let th = document.getElementById('caAppliedRateHeader');
        if (!hasApplied) { if (th) th.style.display = 'none'; return; }
        const trans = head && Array.from(head.children).find(h => h.getAttribute('data-sort') === 'trans_rate'
          || h.textContent.trim().toLowerCase().indexOf('trans. rate') === 0);
        if (!th && trans) {
          th = trans.cloneNode(false);
          th.id = 'caAppliedRateHeader';
          th.textContent = 'Applied Rate ';
          const ind = document.createElement('span');
          ind.className = 'sort-indicator';
          th.appendChild(ind);
          trans.insertAdjacentElement('beforebegin', th);
        }
        if (!th) return;
        th.setAttribute('data-sort', 'applied_rate');
        th.setAttribute('scope', 'col');
        th.style.cursor = 'pointer';
        th.title = APPLIED_RATE_HEAD;
      })();
      // The next step toward Veteran Sprint Goal 3 (Sam, 2026-12-16: uploading JSTs "is only step 1 and the real
      // improvement is creating new artics for the crs on their jsts and then actually awarding (transcribing) the
      // credit"). One step per college, in order, each read at the Veteran Star's own bar of 75%:
      //   upload      JSTs on file for under 75% of the college's reported veterans
      //   apply       under 75% of eligible units applied: create articulations and apply the credit
      //   transcribe  under 75% of applied units transcribed
      //   on_track    all three at 75% or more
      //   unknown     no applied rate for the college yet
      const STEP_BAR = 75;
      const NEXT_STEPS = [
        { key: 'upload', label: 'Upload JSTs' },
        { key: 'apply', label: 'Create articulations and apply credit' },
        { key: 'transcribe', label: 'Transcribe credit' },
        { key: 'on_track', label: 'On track' },
        { key: 'unknown', label: 'Not known' }
      ];
      const NEXT_STEP_LABEL = NEXT_STEPS.reduce((m, k) => { m[k.key] = k.label; return m; }, {});
      function nextStep(row) {
        if (hasJst && row.vets > 0 && (row.jst || 0) / row.vets * 100 < STEP_BAR) return 'upload';
        const ar = appliedRate(row);
        if (ar == null) return 'unknown';
        if (ar < STEP_BAR) return 'apply';
        if ((row.trans_rate || 0) < STEP_BAR) return 'transcribe';
        return 'on_track';
      }

      // DOM references
      const tableBody = document.getElementById('collegeTableBody');
      const totalsRow = document.getElementById('collegeTotalsRow');
      const searchBox = document.getElementById('collegeSearchBox');
      const tierFilter = document.getElementById('tierFilter');
      const districtFilter = document.getElementById('caDistrictFilter');
      const disciplineFilter = document.getElementById('caDisciplineFilter');
      const exportExcelBtn = document.getElementById('exportExcelBtn');
      // One export, Excel, like the other dash tables (Sam, 2026-12-16). A page built before that day still
      // carries the CSV and JSON buttons until the next dashboard run redraws the card: they are hidden.
      ['exportCSVBtn', 'exportJSONBtn'].forEach(id => { const b = document.getElementById(id); if (b) b.hidden = true; });
      if (exportExcelBtn) exportExcelBtn.textContent = 'Export Excel';
      // The card's controls are underlined words like the other dash tables' (Sam, 2026-12-16). A page built
      // before today still carries the gold Custom Report button until the next dashboard run redraws the card
      // from the template, so the look is set here too.
      const ctlWord = b => {
        if (!b) return;
        b.classList.add('analytics-export-btn');
        b.style.cssText = 'min-height:24px;padding:2px 0;font-size:0.75rem;font-weight:600;background:none;border:0;border-radius:0;'
          + 'color:var(--link-text, var(--cobalt));text-decoration:underline;text-underline-offset:3px;cursor:pointer;';
      };
      ctlWord(exportExcelBtn);
      const customReportBtn = document.getElementById('caCustomReportBtn');
      ctlWord(customReportBtn);
      // The card's own rules, injected once so both HTMLs get them with no mirror: the calculation panel reads
      // seal blue as it does in the other dash tables' cards, and each underlined word thickens on hover and
      // shows a focus ring. A page built before today has no ca-card class on the card, so it is set here.
      (function cardCss() {
        const table = document.getElementById('collegeActivityTable');
        let card = table && table.closest ? table.closest('.ca-card') : null;
        for (let n = table; !card && n; n = n.parentElement) { if (n.style && n.style.gridColumn) card = n; }
        if (card) card.classList.add('ca-card');
        if (document.getElementById('ca-card-css')) return;
        const st = document.createElement('style');
        st.id = 'ca-card-css';
        st.textContent = '.ca-card .algo-details summary::before,.ca-card .algo-details[open] summary,'
          + '.ca-card .algo-details .algo-label{color:var(--seal-blue-text);}'
          + '.ca-card #caCustomReportBtn:hover,.ca-card #exportExcelBtn:hover{text-decoration-thickness:2px !important;}'
          + '.ca-card #caCustomReportBtn:focus-visible,.ca-card #exportExcelBtn:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}'
          // The approved table header (Sam, 2026-12-16, S823: "maybe no bold on headers"): centered, the light blue
          // band, plain dark blue words at normal weight, gentle gray lines, no gold. The main table's header cells
          // carry inline styles from the page, so these rules win with !important; the star tables take them too.
          + '#collegeActivityTable thead{background:var(--lib-head-bg) !important;border-bottom:0 !important;}'
          + '#collegeActivityTable thead th,.ca-star-rules thead th,.ca-star-colleges thead th{text-align:center !important;'
          + 'background:var(--lib-head-bg);color:var(--seal-blue-text) !important;font-weight:400 !important;'
          + 'border:1px solid var(--border);border-top:0;border-bottom:0;box-shadow:inset 0 -1px 0 var(--border);}'
          + '#collegeActivityTable thead th:first-child,.ca-star-rules thead th:first-child,.ca-star-colleges thead th:first-child{border-left:0;}'
          + '#collegeActivityTable thead th:last-child,.ca-star-rules thead th:last-child,.ca-star-colleges thead th:last-child{border-right:0;}'
          + '#collegeActivityTable thead th:focus-visible{outline:2px solid var(--cobalt);outline-offset:-2px;}'
          + '.ca-star-colleges button.ca-sort{background:none;border:0;padding:0;margin:0;min-height:24px;min-width:24px;max-width:100%;'
          + 'font:inherit;font-weight:400;color:inherit;cursor:pointer;text-decoration:none;}'
          + '.ca-star-colleges button.ca-sort:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}'
          + '.ca-star-colleges .ca-dir{font-size:0.6rem;margin-left:5px;}';
        document.head.appendChild(st);
      })();
      // The card title is CO blue (Sam, 2026-12-16: "make the title co blue"). The template says so; a page built
      // before that day draws it gold, and its title has no id, so it is found by its words: the nearest span
      // around the table that reads "College Activity".
      (function titleBlue() {
        let title = document.getElementById('caTitle');
        for (let n = document.getElementById('collegeActivityTable'); !title && n; n = n.parentElement) {
          title = Array.from(n.querySelectorAll('span')).find(sp => sp.textContent.trim() === 'College Activity') || null;
        }
        if (title) title.style.color = 'var(--seal-blue-text)';
      })();

      // ── Helpers ────────────────────────────────────────────────
      function fmtD(val) {
        if (!val) return '$0';
        if (val >= 1e9) return '$' + (val / 1e9).toFixed(2) + 'B';
        if (val >= 1e6) return '$' + Math.round(val / 1e6) + 'M';
        if (val >= 1e3) return '$' + (val / 1e3).toFixed(1) + 'K';
        return '$' + Math.round(val);
      }
      // Numbers format with separators; a small-cell-masked count ("<N") or any
      // non-number renders as-is, HTML-escaped (the "<" in "<2" must not be parsed
      // as a stray tag). Exact small counts are never baked — privacy.
      function fmtN(n) {
        if (typeof n === 'number') return n.toLocaleString();
        if (n == null) return '0';
        return String(n).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      }
      function fmtU(n) {
        if (!n) return '0';
        if (n >= 1000) return Math.round(n / 1000) + 'k';
        return n.toLocaleString();
      }
      function tierColor(t) { return t === 'Leading' ? GOLD : (t === 'Advancing' ? BLUE : MUTED); }
      function bc(r) { return r >= 50 ? GREEN : (r >= 25 ? AMBER : MUTED); }
      // "Vets / JST" cell — veterans reported to MIS / JSTs uploaded, ⭐-eligible
      // when JST >= 75% of Vets. Star colleges render the ratio in gold. The
      // visible (N%) = JST as a % of Vets — the star-threshold denominator, so
      // it's easy to see which colleges sit near 75% (Sam, 2026-07-01). Shown
      // only when Vets>0 or JST>0 (— otherwise).
      function vetsJstCell(row) {
        const vets = row.vets || 0, jst = row.jst || 0;
        if (!vets && !jst) return '<span style="color:' + MUTED + ';">—</span>';
        const col = row.vstar ? GOLD : 'var(--text-body)';
        const wt = row.vstar ? '700' : '400';
        const pct = vets ? ' (' + (row.jst_rate || 0) + '%)' : '';
        return '<span title="' + jst + ' JSTs uploaded / ' + vets + ' reported veterans'
          + (vets ? ' = ' + (row.jst_rate || 0) + '% — Veteran Star at 75%+' : '') + '" style="color:'
          + col + ';font-weight:' + wt + ';">' + fmtN(vets) + ' / ' + fmtN(jst) + pct + '</span>';
      }
      // The star shown in the ★ column: the Veteran Star when JST data is loaded,
      // else the legacy "met >=1 criterion" star (graceful degradation).
      function isStar(row) { return hasJst ? !!row.vstar : (row.criteria_met >= 1); }

      // ── Get effective exhibit values when discipline filter is active ──
      function getExhibitVals(row) {
        const disc = disciplineFilter.value;
        if (!disc) return { exhibits: row.exhibits, credit_recs: row.credit_recs, disciplines: row.disciplines };
        const cd = collegeDisciplineDetail[row.college];
        if (!cd || !cd[disc]) return { exhibits: 0, credit_recs: 0, disciplines: 0 };
        return { exhibits: cd[disc].exhibits, credit_recs: cd[disc].recs, disciplines: 1 };
      }

      // ── Render pinned totals row ───────────────────────────────
      function renderTotals() {
        const sums = { students:0, working_adults:0, apprentices:0,
                       eligible_units:0, transcribed_units:0, exhibits:0,
                       credit_recs:0, savings:0, year_impact:0, vets:0, jst:0, vstars:0 };
        const allDiscs = new Set();
        filteredData.forEach(r => {
          // Masked "<N" cells (small-cell suppression) are non-numeric → exclude
          // them from the totals (the row is a floor; suppressed cells are rare).
          if (typeof r.students === 'number') sums.students += r.students;
          if (typeof r.working_adults === 'number') sums.working_adults += r.working_adults;
          if (typeof r.apprentices === 'number') sums.apprentices += r.apprentices;
          sums.vets += r.vets || 0; sums.jst += r.jst || 0; if (r.vstar) sums.vstars++;
          sums.eligible_units += r.eligible_units;
          sums.transcribed_units += r.transcribed_units;
          sums.savings += r.savings;
          sums.year_impact += r.year_impact;
          const ev = getExhibitVals(r);
          sums.exhibits += ev.exhibits;
          sums.credit_recs += ev.credit_recs;
          const cd = collegeDisciplineDetail[r.college];
          if (cd) Object.keys(cd).forEach(d => allDiscs.add(d));
        });
        const discCount = disciplineFilter.value
          ? filteredData.filter(r => { const cd = collegeDisciplineDetail[r.college]; return cd && cd[disciplineFilter.value]; }).length
          : allDiscs.size;

        const s = 'font-size:0.67rem;font-weight:700;padding:0.3rem 0.3rem;text-align:right;color:var(--text-strong);';
        const totPct = sums.vets ? ' (' + Math.round(sums.jst / sums.vets * 100) + '%)' : '';
        const vetsJstTotal = hasJst
          ? `<td style="${s}" title="${sums.vstars} Veteran Star colleges · ${fmtN(sums.jst)} JSTs / ${fmtN(sums.vets)} reported veterans statewide">${fmtN(sums.vets)} / ${fmtN(sums.jst)}${totPct}</td>`
          : '';
        // The applied rate of the rows shown: their applied units over their eligible units, never a mean of rates.
        let te = 0, ta = 0;
        filteredData.forEach(r => { if (appliedRate(r) != null) { te += r.map_eligible_units; ta += r.map_applied_units; } });
        const appliedTotal = !hasApplied ? ''
          : `<td class="ca-applied-rate-total" style="${s}text-align:center;" title="${fmtN(Math.round(ta))} applied of ${fmtN(Math.round(te))} eligible units, for the colleges shown">${te ? Math.round(ta / te * 100) + '%' : '—'}</td>`;
        // Blue for gold, like the other dash tables' total rows (Sam, 2026-12-16).
        const sc = standingCounts(filteredData);
        const standingTotal = TOTAL_PARTS.map(k => sc[k.key] + ' ' + k.short).join('<br>');
        // The hover on the count under the star column: how many of the colleges shown are at three, two and one.
        const goalsTotalTitle = !hasJst ? '' : ' title="' + escAttr(GOAL_COUNT_OPTIONS.filter(o => o.n > 0)
          .map(o => filteredData.filter(r => goalsMet(r).count === o.n).length + ' at ' + o.words).join(', ')
          + ', for the colleges shown') + '"';
        totalsRow.innerHTML = `<tr style="background:var(--lib-head-bg);">
          <td class="ca-goal-stars-total" style="${s}text-align:center;" colspan="2"${goalsTotalTitle}>
            <span style="font-size:0.63rem;color:var(--seal-blue-text);font-weight:700;">${filteredData.length}</span>
          </td>
          <td style="${s}text-align:left;color:var(--seal-blue-text);">Totals <span class="ca-total-colleges" style="font-size:0.6rem;font-weight:400;color:${MUTED};">${filteredData.length} colleges</span></td>
          <td style="${s}">${fmtN(sums.students)}</td>
          ${vetsJstTotal}
          <td class="ca-default-credit-total" style="${s}text-align:center;font-weight:400;font-size:0.6rem;white-space:normal;line-height:1.35;" title="${escAttr(TOTAL_PARTS.map(k => k.label + ': ' + sc[k.key]).join('. '))}">${standingTotal}</td>
          <td style="${s}">${fmtN(sums.working_adults)}</td>
          <td style="${s}">${fmtN(sums.apprentices)}</td>
          <td style="${s}">${fmtU(sums.eligible_units)}</td>
          <td style="${s}">${fmtU(sums.transcribed_units)}</td>
          <td style="${s}">${fmtN(sums.exhibits)}</td>
          <td style="${s}">${fmtN(sums.credit_recs)}</td>
          <td style="${s}">${discCount}</td>
          <td style="${s}">${fmtD(sums.savings)}</td>
          <td style="${s}">${fmtD(sums.year_impact)}</td>
          ${appliedTotal}
          <td style="${s}text-align:center;" colspan="3"></td>
        </tr>`;
      }

      // Default military credit (Sam 2026-12-06 source; column Sam 2026-12-10; the
      // filter is a dropdown since Sam, 2026-12-16). Source: map_dash_student_totals_daily, fields
      // no_default_credit, default_credit_status and default_credit_units, baked
      // into COLLEGE_ACTIVITY_DATA by excel_to_dashboard.py. "Not set up yet" is
      // the existing flag: the college has JST students and nothing is applied on
      // its Default Credit / Basic Military Service rows and default_credit_units
      // is 0. "Set up" is default_credit_status "set_up" and not flagged. Anything
      // else (status unknown, or a stale row whose fields the generator left off)
      // shows a dash. The stale-row guard stays: a flag without a numeric
      // default_credit_units is not drawn as "Not set up yet".
      function defaultCreditState(row) {
        if (typeof row.default_credit_units !== 'number') return 'unknown';
        if (row.no_default_credit === true) return 'not';
        if (row.default_credit_status === 'set_up') return 'set';
        return 'unknown';
      }
      // A header sorts descending on its first click, so "Not set up yet" ranks
      // highest and leads the list there; a dash ranks lowest. Colleges with a
      // default follow by its units, largest first.
      function defaultCreditRank(row) {
        const st = defaultCreditState(row);
        if (st === 'not') return 1e6;
        if (st !== 'set') return -1;
        return typeof row.default_spec_units === 'number' ? row.default_spec_units : 0;
      }
      // The default itself, as MAP holds it (Sam, 2026-12-16: "show MAP's own default credit as course and units,
      // like HEAL 100 3u and PE 100 2u, or 6u elective when there's no course. When MAP has no title for a college,
      // fall back to the unit text"). default_credit_detail is the set of default rows most of the college's
      // students carry, each with MAP's own title or none ([{name, units, kind}], map_dash_student_totals_daily).
      // With no title on any row, or no detail, the cell shows the units by kind (default_spec_area, _course,
      // _elective). "Set up" is left only where MAP shows the default and no units for it.
      function fmtUnits(u) { return (Math.round(u * 100) / 100) + 'u'; }
      function joinAnd(parts) {
        return parts.length < 3 ? parts.join(' and ') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
      }
      function defaultCreditText(row) {
        const detail = Array.isArray(row.default_credit_detail)
          ? row.default_credit_detail.filter(d => d && typeof d.units === 'number' && d.units > 0) : [];
        if (detail.some(d => d.name && String(d.name).trim())) {
          // The same title and units twice is one phrase: "Fitness & Wellness 2 × 1u".
          const seen = new Map();
          detail.forEach(d => {
            const name = d.name ? String(d.name).trim() : '';
            const key = name + '|' + d.units + '|' + (name ? '' : d.kind || '');
            if (!seen.has(key)) seen.set(key, { name, units: d.units, kind: d.kind, n: 0 });
            seen.get(key).n += 1;
          });
          return joinAnd(Array.from(seen.values()).map(d => {
            const units = (d.n > 1 ? d.n + ' × ' : '') + fmtUnits(d.units);
            return d.name ? d.name + ' ' + units : units + (d.kind ? ' ' + d.kind : '');
          }));
        }
        const kinds = [['default_spec_area', 'area'], ['default_spec_course', 'course'], ['default_spec_elective', 'elective']]
          .filter(k => typeof row[k[0]] === 'number' && row[k[0]] > 0)
          .map(k => fmtUnits(row[k[0]]) + ' ' + k[1]);
        if (kinds.length) return kinds.join(', ');
        if (typeof row.default_spec_units === 'number' && row.default_spec_units > 0) return fmtUnits(row.default_spec_units);
        return 'Set up';
      }
      function escAttr(t) { return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
      // Where a college stands on default credit for basic training (Sam, 2026-12-16: "whether a college offers
      // only course credit for default or some combination (which is the old style, even if the combo includes
      // course with area or elective) ... one of them needs to be course only so we know those colleges have
      // satisfied goal 2 entirely"). The standing is the combination of kinds the default gives units for. Veteran
      // Sprint Goal 2 is met by course only; a default that mixes course with area or elective is the old style.
      // One function for the row, the filter, the totals row and the export. The keys, in the filter's order:
      //   course                                              course units and nothing else: Goal 2 met
      //   course_area, course_elective, course_area_elective  course with area or elective: the old style
      //   area, elective, area_elective                       no course units
      //   not                                                 no default set up yet (the flag, with its stale-row guard)
      //   unknown                                             no reading, a stale row, or a default with no units by kind
      // The units by kind come from default_spec_course, _area and _elective, or from the kinds on
      // default_credit_detail where the record carries only those.
      const GOAL = 'Veteran Sprint Goal 2 asks for course credit only.';
      const STANDINGS = [
        { key: 'course', label: 'Course only', option: 'Course only: Goal 2 met',
          help: 'Course only: the default gives course credit and nothing else. Veteran Sprint Goal 2 is met.' },
        { key: 'course_area', label: 'Course and area' },
        { key: 'course_elective', label: 'Course and elective' },
        { key: 'course_area_elective', label: 'Course, area and elective' },
        { key: 'area', label: 'Area only' },
        { key: 'elective', label: 'Elective only' },
        { key: 'area_elective', label: 'Area and elective' },
        { key: 'not', label: 'Not set up yet', help: 'Not set up yet: the college has JST students and no default credit in MAP.' },
        { key: 'unknown', label: 'Not known', help: 'Default military credit status is not known' }
      ];
      STANDINGS.forEach(k => {
        if (!k.option) k.option = k.label;
        if (!k.help) k.help = k.label + (k.key.indexOf('course') === 0
          ? ': the old style, a combination of course credit with other credit. ' : ': the default gives no course credit. ') + GOAL;
      });
      const STANDING_LABEL = {};
      STANDINGS.forEach(k => { STANDING_LABEL[k.key] = k.label; });
      const STANDING_HELP = {};
      STANDINGS.forEach(k => { STANDING_HELP[k.key] = k.help; });
      function defaultCreditStanding(row) {
        const st = defaultCreditState(row);
        if (st === 'not') return 'not';
        if (st !== 'set') return 'unknown';
        const pos = v => typeof v === 'number' && v > 0;
        const detail = Array.isArray(row.default_credit_detail) ? row.default_credit_detail.filter(d => d && pos(d.units)) : [];
        const kinds = ['course', 'area', 'elective'].filter(kind => pos(row['default_spec_' + kind]) || detail.some(d => d.kind === kind));
        return kinds.length ? kinds.join('_') : 'unknown';
      }
      // The totals row's three counts, from the rows shown: course only, every other default, and none yet.
      const TOTAL_PARTS = [
        { key: 'course', label: 'Course only', short: 'course only' },
        { key: 'other', label: 'Other defaults', short: 'other defaults' },
        { key: 'not', label: 'Not set up yet', short: 'not set up yet' }
      ];
      // The column's hover and the footnote under the table: the same words college_activity_template.html carries.
      const DEFAULT_CREDIT_HEAD = 'Where the college stands on default credit for Basic Military Service (JST) in MAP, with the default itself under it. Course only meets Veteran Sprint Goal 2. A combination of course with area or elective is the old style. Not set up yet means no default credit.';
      const DEFAULT_CREDIT_NOTE = 'Default military credit: the column shows where a college stands and, under it, the default it has set up in MAP for Basic Military Service, in units (u). "Course only" means the default gives course credit and nothing else, which meets the Veteran Sprint goal for course credit. A combination, such as "Course and area", is the old style: the goal asks for course credit only. "Area only", "Elective only" and "Area and elective" give no course credit. "Not set up yet" means the college has JST students and no default credit is set up or applied in MAP. A default with no standing above it has no units by kind in MAP, and a dash means the status is not known. JST students are counted at every college; the default units are applied only where a default is set up. The default credit filter beside the discipline filter shows only the colleges at one standing; "All default credit" shows all colleges again. The Excel export carries the standing in its own column.';
      function standingCounts(rows) {
        const n = { other: 0 };
        STANDINGS.forEach(k => { n[k.key] = 0; });
        rows.forEach(r => {
          const k = defaultCreditStanding(r);
          n[k] += 1;
          if (k !== 'course' && k !== 'not' && k !== 'unknown') n.other += 1;
        });
        return n;
      }
      // Goal stars (2026-12-16, asked for so colleges can see who has made good progress on all three Veteran
      // Sprint goals and want to compete). One star per goal a college has met, each read by the predicate the
      // page already had:
      //   Goal 1  jst        the Veteran Star, row.vstar: JSTs uploaded for GOAL_JST_BAR% of reported veterans
      //   Goal 2  course     defaultCreditStanding(row) === 'course', the filter's "Course only: Goal 2 met"
      //   Goal 3  delivered  creditDelivered(row) >= GOAL_DELIVERED_BAR
      // Credit delivered is MAP's transcribed units over MAP's eligible units, from the same nightly row as the
      // Applied rate (map_dash_student_totals_daily; map_transcribed_units and map_eligible_units, baked in by
      // excel_to_dashboard.py). A goal with no reading is "not measured" (null): it is never met and never counted
      // as missed. The stars are drawn only when JST data is loaded; without it the column keeps its older star.
      const GOAL_JST_BAR = 75;
      const GOAL_DELIVERED_BAR = 25;
      function creditDelivered(row) {
        const e = row.map_eligible_units, t = row.map_transcribed_units;
        if (typeof e !== 'number' || !(e > 0) || typeof t !== 'number' || t < 0) return null;
        return t / e * 100;
      }
      const GOALS = [
        { key: 'jst', met: 'JSTs uploaded', want: 'JSTs uploaded for ' + GOAL_JST_BAR + '% of reported veterans', column: 'Goal 1 JSTs uploaded',
          now: row => (row.vets > 0 ? (row.jst_rate || 0) + '%' : '') },
        { key: 'course', met: 'course credit only', want: 'course credit only as the default for basic training', column: 'Goal 2 course credit only',
          now: row => STANDING_LABEL[defaultCreditStanding(row)].toLowerCase() },
        { key: 'delivered', met: 'credit delivered ' + GOAL_DELIVERED_BAR + '% or more', want: 'credit delivered ' + GOAL_DELIVERED_BAR + '% or more',
          column: 'Goal 3 credit delivered', now: row => Math.floor(creditDelivered(row)) + '%' }
      ];
      GOALS.forEach((g, i) => { g.option = 'Goal ' + (i + 1) + ' met: ' + g.want; });
      function goalsMet(row) {
        const standing = defaultCreditStanding(row), cd = creditDelivered(row);
        const m = { jst: !!row.vstar, course: standing === 'unknown' ? null : standing === 'course', delivered: cd == null ? null : cd >= GOAL_DELIVERED_BAR };
        m.count = GOALS.filter(g => m[g.key] === true).length;
        return m;
      }
      // Stars four and five (Sam, 2026-12-16; S824-S825). Team only: they show on this table and its star table,
      // never on My College or a public page. Each door's count comes from map_college_star_doors(), baked in as
      // row.star_doors by excel_to_dashboard.py. A door is open at its cut score:
      //   clep 20+ exams · license 3+ (journeyworker card or license) · nc_hs 5+ (noncredit, adult school or high
      //   school) · ic 25+ (industry certifications) · appr 10+ (apprenticeship). AP and IB are left out.
      // Star four: four of the five doors open. Star five: star four, plus credit transcribed through two or more
      // doors and 100+ transcribed units. The license door is not measured yet: no curated license flag exists, so
      // its count is shown and never decides a star. A star that would turn on it reads "not measured".
      const DOORS = [
        { key: 'clep', label: 'CLEP exams', bar: 20, unit: 'exams' },
        { key: 'license', label: 'Journeyworker card or license', bar: 3, unit: 'credentials', unmeasured: true },
        { key: 'nc_hs', label: 'Noncredit, adult school or high school', bar: 5, unit: 'exhibits' },
        { key: 'ic', label: 'Industry certifications', bar: 25, unit: 'exhibits' },
        { key: 'appr', label: 'Apprenticeship', bar: 10, unit: 'exhibits' }
      ];
      const STAR4_DOORS = 4, STAR5_TX_DOORS = 2, STAR5_UNITS = 100;
      const hasStarDoors = Array.isArray(window.COLLEGE_ACTIVITY_DATA)
        && window.COLLEGE_ACTIVITY_DATA.some(r => r && r.star_doors);
      // { open: [door keys], unread: [door keys], txDoors: n, units: n, star4: bool|null, star5: bool|null }
      function starDoors(row) {
        const d = row.star_doors;
        if (!hasStarDoors || !d) return null;
        const open = [], unread = [];
        DOORS.forEach(k => {
          if (k.unmeasured) unread.push(k.key);
          else if ((d[k.key] || 0) >= k.bar) open.push(k.key);
        });
        const tx = d.tx || {};
        const txDoors = DOORS.filter(k => !k.unmeasured && (tx[k.key] || 0) > 0).length;
        const units = d.tx_units || 0;
        const star4 = open.length >= STAR4_DOORS ? true : (open.length + unread.length >= STAR4_DOORS ? null : false);
        // No MAP student rows (no college_id; COBIx on #4966): the exhibit doors still decide star four, and star five
        // has nothing to read, so it says so instead of "Not yet" over 0 units.
        const noRecords = d.no_records === true;
        const star5 = noRecords ? null : star4 === false ? false
          : (star4 === true ? (txDoors >= STAR5_TX_DOORS && units >= STAR5_UNITS) : null);
        return { open, unread, txDoors, units, star4, star5, noRecords };
      }
      // The college's stars out of five: the three goals, then four and five.
      function starCount(row) {
        const sd = starDoors(row);
        return goalsMet(row).count + (sd && sd.star4 === true ? 1 : 0) + (sd && sd.star5 === true ? 1 : 0);
      }
      function starDoorWords(row) {
        if (!hasStarDoors) return '';
        const sd = starDoors(row);
        if (!sd) return ' Stars four and five: no MAP student records for this college yet.';
        const s4 = sd.star4 === true ? 'Star four met' : (sd.star4 === false ? 'Star four not yet' : 'Star four not measured');
        const s5 = sd.noRecords ? 'star five: no MAP student records'
          : (sd.star5 === true ? 'star five met' : (sd.star5 === false ? 'star five not yet' : 'star five not measured'));
        return ' ' + s4 + ' (' + sd.open.length + ' of ' + DOORS.length + ' doors open; the license door is not measured yet); '
          + s5 + (sd.noRecords ? '.' : ' (' + sd.txDoors + ' doors with credit transcribed, ' + Math.round(sd.units).toLocaleString() + ' units).');
      }
      // The cell's words, for the hover and for a screen reader: what is met, what is not yet (with where the
      // college is now), and what has no reading.
      function goalWords(row) {
        const m = goalsMet(row);
        const met = GOALS.filter(g => m[g.key] === true).map(g => g.met);
        const notYet = GOALS.filter(g => m[g.key] === false).map(g => { const now = g.now(row); return g.want + (now ? ' (now ' + now + ')' : ''); });
        const unread = GOALS.filter(g => m[g.key] == null).map(g => g.met);
        return m.count + ' of ' + GOALS.length + ' Veteran Sprint goals met' + (met.length ? ': ' + met.join('; ') : '') + '.'
          + (notYet.length ? ' Not yet: ' + notYet.join('; ') + '.' : '')
          + (unread.length ? ' Not measured: ' + unread.join('; ') + '.' : '')
          + starDoorWords(row);
      }
      const GOAL_STARS_HEAD = 'Veteran Sprint goals met, one star for each. ' + GOALS.map((g, i) => 'Goal ' + (i + 1) + ': ' + g.want + '.').join(' ');
      const GOAL_STARS_LEGEND = 'One star for each Veteran Sprint goal a college has met. ' + GOALS.map((g, i) => 'Goal ' + (i + 1) + ': ' + g.want + '.').join(' ')
        + ' Credit delivered is the units a college has transcribed, out of the units MAP counts its students as eligible for.';
      const SR_ONLY = 'display:inline-block;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;vertical-align:top;';
      // One star mark per goal met, the column's own mark. The stars may wrap inside the cell, so three never
      // widen the table. With none met the cell is empty to the eye and still says so in words.
      function goalStarsCell(row) {
        const n = starCount(row), words = escAttr(goalWords(row));
        const stars = Array(n).fill('<span aria-hidden="true">&#11088;</span>').join('');
        return '<td class="ca-goal-stars-cell" data-goals="' + n + '" title="' + words + '" style="padding:0.2rem 0.2rem;text-align:center;font-size:0.6rem;line-height:1.2;white-space:nowrap;">'
          + '<span class="ca-goal-stars" role="img" aria-label="' + words + '"' + (n ? '' : ' style="' + SR_ONLY + '"') + '>' + stars + '</span></td>';
      }
      const GOAL_COUNT_OPTIONS = [
        { key: 'n3', n: 3, label: 'All three goals', words: 'three goals' },
        { key: 'n2', n: 2, label: 'Two goals', words: 'two' },
        { key: 'n1', n: 1, label: 'One goal', words: 'one' },
        { key: 'n0', n: 0, label: 'No goals yet' }
      ];
      function goalFilterMatch(row, key) {
        const m = goalsMet(row);
        const byCount = GOAL_COUNT_OPTIONS.find(o => o.key === key);
        return byCount ? m.count === byCount.n : m[key] === true;
      }
      const GOAL_FILTER_LABEL = {};
      GOAL_COUNT_OPTIONS.forEach(o => { GOAL_FILTER_LABEL[o.key] = o.label; });
      GOALS.forEach((g, i) => { GOAL_FILTER_LABEL[g.key] = 'Goal ' + (i + 1) + ' met'; });

      // Words for the export and the hover: the same text the cell draws, in full.
      function defaultCreditWords(row) {
        const st = defaultCreditState(row);
        return st === 'not' ? 'Not set up yet' : (st === 'set' ? defaultCreditText(row) : '—');
      }
      function defaultCreditCell(row) {
        const st = defaultCreditState(row);
        const standing = defaultCreditStanding(row);
        const base = 'padding:0.2rem 0.3rem;font-size:0.67rem;text-align:center;white-space:nowrap;';
        if (st === 'not') {
          return '<td class="ca-default-credit-cell" data-dc="not" data-standing="not" style="' + base + 'color:var(--text-muted);">'
            + '<span class="ca-dc-standing">Not set up yet</span></td>';
        }
        if (st === 'set') {
          // The standing in words above the default itself. A long default is cut with an ellipsis inside the
          // cell; the hover and the screen reader get it whole. Weight, never color, sets the standing apart.
          const words = escAttr(defaultCreditText(row));
          const line = 'display:block;max-width:190px;overflow:hidden;text-overflow:ellipsis;';
          const known = standing !== 'unknown';
          const title = known ? escAttr(STANDING_HELP[standing]) + ' Default: ' + words : words;
          return '<td class="ca-default-credit-cell" data-dc="set" data-standing="' + standing + '" title="' + title + '" style="' + base
            + 'color:var(--text-body);max-width:190px;overflow:hidden;text-overflow:ellipsis;">'
            + (known ? '<span class="ca-dc-standing" style="' + line + 'font-weight:600;color:var(--text-strong);">' + STANDING_LABEL[standing] + '</span>' : '')
            + '<span class="ca-dc-default" style="' + line + (known ? 'font-size:0.62rem;' : '') + '">' + words + '</span></td>';
        }
        // The dash is hidden from a screen reader, which hears "Not known". The
        // words stay in flow (1px, clipped, never position:absolute): an absolute
        // span here escapes the table's scroll box and widened the phone page by
        // the table's width (measured at 390px).
        return '<td class="ca-default-credit-cell" data-dc="unknown" data-standing="unknown" style="' + base + 'color:var(--text-muted);" title="Default military credit status is not known">'
          + '<span aria-hidden="true">—</span><span class="ca-dc-sr" style="display:inline-block;width:1px;height:1px;margin:-1px;'
          + 'overflow:hidden;clip-path:inset(50%);white-space:nowrap;vertical-align:top;">Not known</span></td>';
      }
      // The default credit filter (Sam, 2026-12-16: "if we can avoid a new colum and just use a drop down filter,
      // that would be preferable. it's ok to offer lots of choices in the drop down (different combos) but one of
      // them needs to be course only"). A dropdown beside the discipline filter, drawn like the other three: "All
      // default credit" first, then one option per combination the data holds, each with its count computed from
      // the data, course only first. "All default credit" is how the filter clears. Nothing is stored, so a visit
      // starts on All. A page built before that day has no such select, so it is made here.
      const allStandingCounts = standingCounts(allData);
      let defaultCreditFilter = document.getElementById('caDefaultCreditFilter');
      if (!defaultCreditFilter && disciplineFilter) {
        defaultCreditFilter = document.createElement('select');
        defaultCreditFilter.id = 'caDefaultCreditFilter';
        defaultCreditFilter.style.cssText = disciplineFilter.style.cssText;
        disciplineFilter.insertAdjacentElement('afterend', defaultCreditFilter);
      }
      if (defaultCreditFilter) {
        defaultCreditFilter.setAttribute('aria-label', 'Filter by default credit');
        defaultCreditFilter.textContent = '';
        const opt = (value, text) => {
          const o = document.createElement('option');
          o.value = value; o.textContent = text;
          defaultCreditFilter.appendChild(o);
        };
        opt('', 'All default credit');
        STANDINGS.filter(k => allStandingCounts[k.key] > 0).forEach(k => opt(k.key, k.option + ' (' + allStandingCounts[k.key] + ')'));
        defaultCreditFilter.value = '';
      }
      // The Next step filter, drawn like the others, each step with its count from the data. "All next steps"
      // clears it; nothing is stored. A page built before 2026-12-16 has no such select, so it is made here.
      let nextStepFilter = document.getElementById('caNextStepFilter');
      if (!hasApplied) { if (nextStepFilter) nextStepFilter.style.display = 'none'; nextStepFilter = null; }
      else if (!nextStepFilter && (defaultCreditFilter || disciplineFilter)) {
        nextStepFilter = document.createElement('select');
        nextStepFilter.id = 'caNextStepFilter';
        nextStepFilter.style.cssText = disciplineFilter.style.cssText;
        (defaultCreditFilter || disciplineFilter).insertAdjacentElement('afterend', nextStepFilter);
      }
      if (nextStepFilter) {
        nextStepFilter.setAttribute('aria-label', 'Filter by next step');
        nextStepFilter.textContent = '';
        const counts = {};
        allData.forEach(r => { const k = nextStep(r); counts[k] = (counts[k] || 0) + 1; });
        const add = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; nextStepFilter.appendChild(o); };
        add('', 'All next steps');
        NEXT_STEPS.filter(k => counts[k.key] > 0).forEach(k => add(k.key, k.label + ' (' + counts[k.key] + ')'));
        nextStepFilter.value = '';
      }
      // The Goals met filter, drawn like the others: by the number of goals met, then one option per goal, each
      // with its count from the data. The first option clears it; nothing is stored, so a visit starts there. A
      // page built before 2026-12-16 has no such select, so it is made here. Without JST data there are no goal
      // stars and no filter.
      let goalsFilter = document.getElementById('caGoalsFilter');
      if (!hasJst) { if (goalsFilter) goalsFilter.style.display = 'none'; goalsFilter = null; }
      else if (!goalsFilter && (nextStepFilter || defaultCreditFilter || disciplineFilter)) {
        goalsFilter = document.createElement('select');
        goalsFilter.id = 'caGoalsFilter';
        goalsFilter.style.cssText = disciplineFilter.style.cssText;
        (nextStepFilter || defaultCreditFilter || disciplineFilter).insertAdjacentElement('afterend', goalsFilter);
      }
      if (goalsFilter) {
        goalsFilter.setAttribute('aria-label', 'Filter by Veteran Sprint goals met');
        goalsFilter.textContent = '';
        const add = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; goalsFilter.appendChild(o); };
        const count = key => allData.filter(r => goalFilterMatch(r, key)).length;
        add('', 'Goals met: all colleges');
        GOAL_COUNT_OPTIONS.forEach(o => add(o.key, o.label + ' (' + count(o.key) + ')'));
        GOALS.forEach(g => add(g.key, g.option + ' (' + count(g.key) + ')'));
        goalsFilter.value = '';
      }
      // The underlined words that filtered by standing from 2026-12-10 to 2026-12-16 are gone (Sam, 2026-12-16:
      // "filter is still showing up for no default credit with no way to clear it. shouldn't be there"). A page
      // built before that day still carries #caNoDefaultChip in its markup: it is removed here, with the row
      // that held it once that row is empty.
      ['caNoDefaultChip', 'caStandingCourseChip', 'caStandingAreaChip', 'caStandingLabel', 'caNoDefaultClear'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const row = el.parentElement;
        el.remove();
        if (row && row.tagName === 'DIV' && !row.children.length && !row.textContent.trim()) row.remove();
      });
      // The column's hover and the footnote say what the standings mean now; an older page's words are replaced.
      (function standingWords() {
        const th = document.querySelector('#collegeActivityTable thead th[data-sort="default_credit"]');
        if (th) th.title = DEFAULT_CREDIT_HEAD;
        const note = document.querySelector('.ca-default-credit-note');
        if (note) note.textContent = DEFAULT_CREDIT_NOTE;
      })();

      // The Applied rate cell: the same bar as Trans. Rate, with the number beside it. The hover gives the units
      // behind it and the college's next step in words.
      function appliedRateCell(row) {
        if (!hasApplied) return '';
        const ar = appliedRate(row);
        const step = 'Next step: ' + NEXT_STEP_LABEL[nextStep(row)] + '.';
        if (ar == null) {
          return '<td class="ca-applied-rate-cell" data-step="' + nextStep(row) + '" style="padding:0.2rem 0.3rem;text-align:center;font-size:0.67rem;color:var(--text-muted);" title="Applied rate is not known. ' + step + '">'
            + '<span aria-hidden="true">—</span><span style="display:inline-block;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;vertical-align:top;">Not known</span></td>';
        }
        const title = fmtN(Math.round(row.map_applied_units)) + ' applied of ' + fmtN(Math.round(row.map_eligible_units)) + ' eligible units. ' + step;
        return '<td class="ca-applied-rate-cell" data-step="' + nextStep(row) + '" style="padding:0.2rem 0.3rem;text-align:center;" title="' + escAttr(title) + '">'
          + '<div style="display:flex;align-items:center;gap:3px;justify-content:center;">'
          + '<div style="width:40px;height:5px;background:var(--surface-muted);border-radius:3px;overflow:hidden;">'
          + '<div style="width:' + (Math.min(ar / 100, 1) * 40) + 'px;height:100%;background:' + bc(ar) + ';border-radius:3px;"></div></div>'
          + '<span style="font-size:0.6rem;color:' + MUTED + ';">' + ar.toFixed(0) + '%</span></div></td>';
      }

      // ── Render data rows ───────────────────────────────────────
      function renderTable() {
        tableBody.innerHTML = '';
        filteredData.forEach(row => {
          const tr = document.createElement('tr');
          tr.style.borderBottom = '1px solid var(--border)';
          const tc = tierColor(row.tier), word = tc === BLUE ? 'var(--link-text, ' + BLUE + ')' : tc;   // the word; its edge keeps the blue
          const nc = row.tier === 'Leading' ? 'var(--text-strong)' : 'var(--text-body)';
          const brc = bc(row.trans_rate);
          const ev = getExhibitVals(row);

          // With JST data the star cell is goalStarsCell; this is the older star, kept for a page without it.
          const star = isStar(row) ? '<span title="MAP Star College (≥1 criterion)">&#11088;</span>' : '';
          const vetsJstTd = hasJst
            ? `<td style="padding:0.2rem 0.3rem;font-size:0.67rem;text-align:right;white-space:nowrap;">${vetsJstCell(row)}</td>`
            : '';
          const dots = Array(5).fill(0).map((_,i) =>
            '<span style="color:' + (i < row.criteria_met ? GOLD : MUTED) + ';font-size:0.7rem;">' + (i < row.criteria_met ? '●' : '○') + '</span>'
          ).join('');

          let laHtml = '—';
          let laColor = MUTED;
          if (row.last_activity_days !== null) {
            const d = row.last_activity_days;
            laColor = d <= 30 ? GREEN : (d <= 90 ? AMBER : RED);
            const label = d < 365 ? d + 'd' : Math.floor(d/365) + 'y ' + Math.floor((d%365)/30) + 'm';
            laHtml = '<span style="color:' + laColor + ';">● ' + label + '</span>';
          }

          tr.innerHTML = `
            <td style="padding:0.2rem 0.3rem;text-align:center;font-size:0.6rem;">
              <span style="color:${word};font-weight:700;border:1px solid ${tc};border-radius:2px;padding:0.02rem 0.2rem;font-size:0.55rem;text-transform:uppercase;letter-spacing:0.3px;">${row.tier}</span>
            </td>
            ${hasJst ? goalStarsCell(row) : `<td style="padding:0.2rem 0.2rem;text-align:center;font-size:0.7rem;">${star}</td>`}
            <td style="padding:0.2rem 0.3rem;font-size:0.68rem;color:${nc};white-space:nowrap;">${row.college}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtN(row.students)}</td>
            ${vetsJstTd}
            ${defaultCreditCell(row)}
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtN(row.working_adults)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtN(row.apprentices)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtU(row.eligible_units)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtU(row.transcribed_units)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtN(ev.exhibits)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtN(ev.credit_recs)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${ev.disciplines}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtD(row.savings)}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.67rem;color:var(--text-body);text-align:right;">${fmtD(row.year_impact)}</td>
            ${appliedRateCell(row)}
            <td style="padding:0.2rem 0.3rem;text-align:center;">
              <div style="display:flex;align-items:center;gap:3px;justify-content:center;">
                <div style="width:40px;height:5px;background:var(--surface-muted);border-radius:3px;overflow:hidden;">
                  <div style="width:${Math.min(row.trans_rate/100,1)*40}px;height:100%;background:${brc};border-radius:3px;"></div>
                </div>
                <span style="font-size:0.6rem;color:${MUTED};">${row.trans_rate.toFixed(0)}%</span>
              </div>
            </td>
            <td style="padding:0.2rem 0.3rem;text-align:center;">${dots}</td>
            <td style="padding:0.2rem 0.3rem;text-align:center;font-size:0.62rem;">${laHtml}</td>
          `;
          tableBody.appendChild(tr);
        });
        renderTotals();
      }

      // ── Filter + Sort ──────────────────────────────────────────
      function applyFilters() {
        const search = searchBox.value.toLowerCase();
        const tier = tierFilter.value;
        const district = districtFilter.value;
        const disc = disciplineFilter.value;
        const standing = defaultCreditFilter ? defaultCreditFilter.value : '';
        const step = nextStepFilter ? nextStepFilter.value : '';
        const goal = goalsFilter ? goalsFilter.value : '';

        // With no sort on, the rows keep the data's own order (the third click on a header).
        filteredData = allData.filter(row => {
          if (search && !row.college.toLowerCase().includes(search)) return false;
          if (tier && row.tier !== tier) return false;
          if (district && row.district !== district) return false;
          if (disc) {
            const cd = collegeDisciplineDetail[row.college];
            if (!cd || !cd[disc]) return false;
          }
          if (standing && defaultCreditStanding(row) !== standing) return false;
          if (step && nextStep(row) !== step) return false;
          if (goal && !goalFilterMatch(row, goal)) return false;
          return true;
        });

        if (sortKey) {
          filteredData.sort((a, b) => {
            let va = a[sortKey], vb = b[sortKey];
            if (sortKey === 'applied_rate') {
              va = appliedRate(a);
              vb = appliedRate(b);
            } else if (sortKey === 'default_credit') {
              va = defaultCreditRank(a);
              vb = defaultCreditRank(b);
            } else if (sortKey === 'vstar') {
              // The number of goals met; without JST data, the older star.
              va = hasJst ? starCount(a) : (isStar(a) ? 1 : 0);
              vb = hasJst ? starCount(b) : (isStar(b) ? 1 : 0);
            } else if (disc && (sortKey === 'exhibits' || sortKey === 'credit_recs' || sortKey === 'disciplines')) {
              const aev = getExhibitVals(a), bev = getExhibitVals(b);
              va = sortKey === 'disciplines' ? aev.disciplines : aev[sortKey];
              vb = sortKey === 'disciplines' ? bev.disciplines : bev[sortKey];
            }
            // A small-cell-masked count ("<N") sorts as ~N-1 (between 0 and N), so
            // suppressed rows land in their right numeric spot, not lexically.
            if (typeof va === 'string' && /^<\d/.test(va)) va = parseInt(va.slice(1), 10) - 1;
            if (typeof vb === 'string' && /^<\d/.test(vb)) vb = parseInt(vb.slice(1), 10) - 1;
            if (typeof va === 'string') va = va.toLowerCase();
            if (typeof vb === 'string') vb = vb.toLowerCase();
            if (va == null) va = sortAsc ? Infinity : -Infinity;
            if (vb == null) vb = sortAsc ? Infinity : -Infinity;
            if (va < vb) return sortAsc ? -1 : 1;
            if (va > vb) return sortAsc ? 1 : -1;
            return 0;
          });
        }
        renderTable();
      }

      // ── Export ──────────────────────────────────────────────────
      function buildExportFilename(ext) {
        const parts = ['College_Activity'];
        const dist = districtFilter.value;
        const tier = tierFilter.value;
        const disc = disciplineFilter.value;
        const search = searchBox.value.trim();
        if (dist) parts.push(dist.replace(/[^a-zA-Z0-9]+/g, '_'));
        if (tier) parts.push(tier);
        if (disc) parts.push(disc.replace(/[^a-zA-Z0-9]+/g, '_'));
        if (search) parts.push(search.replace(/[^a-zA-Z0-9]+/g, '_'));
        const standing = defaultCreditFilter ? defaultCreditFilter.value : '';
        const step = nextStepFilter ? nextStepFilter.value : '';
        if (standing) parts.push(STANDING_LABEL[standing].replace(/[^a-zA-Z0-9]+/g, '_'));
        if (step) parts.push(NEXT_STEP_LABEL[step].replace(/[^a-zA-Z0-9]+/g, '_'));
        const goal = goalsFilter ? goalsFilter.value : '';
        if (goal) parts.push(GOAL_FILTER_LABEL[goal].replace(/[^a-zA-Z0-9]+/g, '_'));
        if (parts.length === 1) parts.push('All_Colleges');
        return parts.join('_') + '.' + ext;
      }

      function showToast(msg) {
        let toast = document.getElementById('ca-export-toast');
        if (!toast) {
          toast = document.createElement('div');
          toast.id = 'ca-export-toast';
          Object.assign(toast.style, {
            position:'fixed', bottom:'2rem', right:'2rem', padding:'0.75rem 1.25rem',
            background:'var(--hunter)', color:'var(--on-accent)', borderRadius:'8px',
            fontSize:'0.85rem', fontWeight:'600', zIndex:'99999',
            boxShadow:'0 6px 20px rgba(20,20,30,0.2)', opacity:'0',
            transition:'opacity 0.3s ease', pointerEvents:'none'
          });
          document.body.appendChild(toast);
        }
        toast.textContent = msg;
        toast.style.opacity = '1';
        setTimeout(() => { toast.style.opacity = '0'; }, 3500);
      }

      function goalExport(r) {
        const m = goalsMet(r), cd = creditDelivered(r), out = { 'Goals met': m.count };
        GOALS.forEach(g => { out[g.column] = m[g.key] === true ? 'Yes' : ''; });
        out['Credit delivered %'] = cd == null ? '' : Math.round(cd * 10) / 10;
        if (hasStarDoors) {
          const sd = starDoors(r), yn = v => (v === true ? 'Yes' : (v === false ? '' : 'Not measured'));
          out['Stars'] = starCount(r);
          out['Star 4 four doors'] = sd ? yn(sd.star4) : 'No MAP student records';
          out['Star 5 credit through two doors'] = sd && !sd.noRecords ? yn(sd.star5) : 'No MAP student records';
          out['Doors open'] = sd ? sd.open.length : '';
          out['Transcribed units by door'] = sd && !sd.noRecords ? Math.round(sd.units) : '';
        }
        return out;
      }
      function exportData(format) {
        const disc = disciplineFilter.value;
        const rows = filteredData.map(r => {
          const ev = getExhibitVals(r);
          return {
            Tier: r.tier, College: r.college, District: r.district,
            Students: r.students,
            ...(hasJst ? { Vets: r.vets, JST: r.jst, 'JST %': r.jst_rate, 'Veteran Star': r.vstar ? 'Yes' : '' } : {}),
            ...(hasJst ? goalExport(r) : {}),
            'Default military credit': defaultCreditWords(r),
            'Default credit standing': STANDING_LABEL[defaultCreditStanding(r)],
            'Working Adults': r.working_adults,
            Apprentices: r.apprentices, 'Applied Units': Math.round(r.eligible_units),
            'Transcribed Units': Math.round(r.transcribed_units),
            Exhibits: ev.exhibits, 'Credit Recs': ev.credit_recs, Disciplines: ev.disciplines,
            Savings: r.savings, '20-Year Impact': r.year_impact,
            ...(hasApplied ? { 'Eligible Units': typeof r.map_eligible_units === 'number' ? Math.round(r.map_eligible_units) : '',
              'Applied Rate %': appliedRate(r) == null ? '' : Math.round(appliedRate(r)), 'Next step': NEXT_STEP_LABEL[nextStep(r)] } : {}),
            'Trans Rate %': r.trans_rate, 'Criteria Met': r.criteria_met,
            'Last Activity Days': r.last_activity_days
          };
        });
        if (!rows.length) { showToast('No data to export'); return; }

        const hdr = Object.keys(rows[0]);
        function toCSV() {
          return [hdr.join(','), ...rows.map(r =>
            hdr.map(h => { const v = r[h]; return typeof v === 'string' && /[",\n]/.test(v) ? '"'+v.replace(/"/g, '""')+'"' : (v==null?'':v); }).join(',')
          )].join('\n');
        }
        function dl(blob, name) {
          const u = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u);
        }

        // One export: Excel. Where the Excel library did not load, the same rows go out as CSV, which Excel opens.
        let fname;
        if (typeof XLSX !== 'undefined') {
          fname = buildExportFilename('xlsx');
          const ws = XLSX.utils.json_to_sheet(rows);
          const wb = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'College Activity');
          XLSX.writeFile(wb, fname);
        } else {
          fname = buildExportFilename('csv');
          dl(new Blob([toCSV()],{type:'text/csv'}), fname);
        }
        showToast('✅ Export complete — ' + rows.length + ' colleges → ' + fname);
      }

      // ── Custom Report integration ──────────────────────────────
      // The College Activity panel uses a college-specific report generator
      // (college_report_generator.js). Falls back to the project-level
      // generator if the college one hasn't loaded.
      // The report reads each college's stars in the table's own words, never a copy of the rules (S825).
      window.CPL_COLLEGE_ACTIVITY_WORDS = { goals: row => (hasJst ? goalWords(row) : '') };
      if (customReportBtn) {
        customReportBtn.addEventListener('click', () => {
          window._caFilteredData = filteredData;
          window._caAllData = allData;
          if (typeof window.openCollegeReportModal === 'function') {
            window.openCollegeReportModal();
          } else if (typeof window.openReportModal === 'function') {
            window.openReportModal();
          } else {
            alert('Custom Report generator not available. Ensure college_report_generator.js is loaded.');
          }
        });
      }

      // ── Event listeners ────────────────────────────────────────
      searchBox.addEventListener('input', applyFilters);
      tierFilter.addEventListener('change', applyFilters);
      districtFilter.addEventListener('change', applyFilters);
      disciplineFilter.addEventListener('change', applyFilters);
      if (defaultCreditFilter) defaultCreditFilter.addEventListener('change', applyFilters);
      if (nextStepFilter) nextStepFilter.addEventListener('change', applyFilters);
      if (goalsFilter) goalsFilter.addEventListener('change', applyFilters);
      exportExcelBtn.addEventListener('click', () => exportData('excel'));

      // Every column sorts (Sam, 2026-12-16), and a sort only sorts: it sets sortKey and sortAsc and redraws, and
      // never touches a filter (tests/college_activity_sort_filters.test.js). A header cycles in three clicks
      // (Sam, 2026-12-16: "column should sort up, down, and no sort--so 3 clicks"): its first direction, the other
      // direction, then no sort, where the rows fall back to the data's own order. A click on another header
      // starts that header's cycle. A header whose column a page built before that day left unsortable gets its
      // key here.
      Array.from(document.querySelectorAll('#collegeActivityTable thead th')).forEach(th => {
        if (th.getAttribute('data-sort')) return;
        const word = th.textContent.trim().toLowerCase();
        const key = word.indexOf('trans. rate') === 0 ? 'trans_rate' : (word.indexOf('criteria') === 0 ? 'criteria_met' : null);
        if (!key) return;
        th.setAttribute('data-sort', key);
        th.style.cursor = 'pointer';
        if (!th.querySelector('.sort-indicator')) {
          const ind = document.createElement('span');
          ind.className = 'sort-indicator';
          th.appendChild(document.createTextNode(' '));
          th.appendChild(ind);
        }
      });
      const headers = document.querySelectorAll('#collegeActivityTable th[data-sort]');
      function sortBy(header) {
        const newKey = header.getAttribute('data-sort');
        const firstAsc = (newKey === 'college' || newKey === 'tier');
        if (sortKey !== newKey) { sortKey = newKey; sortAsc = firstAsc; }
        else if (sortAsc === firstAsc) sortAsc = !firstAsc;
        else sortKey = null;
        headers.forEach(h => {
          const ind = h.querySelector('.sort-indicator');
          if (ind) ind.textContent = '';
          h.setAttribute('aria-sort', 'none');
        });
        if (sortKey) {
          const ind = header.querySelector('.sort-indicator');
          if (ind) ind.textContent = sortAsc ? ' ▲' : ' ▼';
          header.setAttribute('aria-sort', sortAsc ? 'ascending' : 'descending');
        }
        applyFilters();
      }
      headers.forEach(header => {
        header.setAttribute('tabindex', '0');
        header.setAttribute('aria-sort', header.getAttribute('data-sort') === sortKey ? 'descending' : 'none');
        header.addEventListener('click', () => sortBy(header));
        header.addEventListener('keydown', (e) => {
          if (e.target !== header || (e.key !== 'Enter' && e.key !== ' ')) return;
          e.preventDefault();
          sortBy(header);
        });
      });

      // The Vets/JST column + Veteran-Star legend depend on veteran_jst.json
      // being published. Until it is, hide the column header and restore the
      // criteria-star legend text (the data rows already skip the cell).
      if (hasJst) {
        // The star column's hover and the legend explain the three stars, with each bar read from its constant.
        const starHead = document.querySelector('#collegeActivityTable thead th[data-sort="vstar"]');
        if (starHead) { starHead.title = GOAL_STARS_HEAD; starHead.setAttribute('scope', 'col'); }
        const legend = document.getElementById('caStarLegend');
        if (legend) legend.textContent = GOAL_STARS_LEGEND + (hasStarDoors
          ? ' Star four: credit through four of five doors. Star five: star four plus credit transcribed through two doors. The tables below explain each star.'
          : '');
      }
      if (!hasJst) {
        const vetsJstHeader = document.getElementById('caVetsJstHeader');
        if (vetsJstHeader) vetsJstHeader.style.display = 'none';
        const starLegend = document.getElementById('caStarLegend');
        if (starLegend) starLegend.textContent = 'MAP Star College (≥1 criterion)';
      }

      // Initial render (sorted by students desc)

      // Resizable columns (Sam's dash rule: every column resizable). A thin grip
      // on the right edge of each header; drag to resize, double-click to reset.
      (function enableColumnResize() {
        const table = document.getElementById('collegeActivityTable');
        if (!table) return;
        const headRow = table.querySelector('thead tr');
        if (!headRow) return;
        // A hidden header (Vets / JST before veteran_jst.json is published) has no
        // cells under it, so it gets no col and no grip, or every col after it
        // would sit one column off.
        const ths = Array.from(headRow.children).filter(th => th.style.display !== 'none');
        let colgroup = table.querySelector('colgroup');
        if (!colgroup) {
          colgroup = document.createElement('colgroup');
          ths.forEach(() => colgroup.appendChild(document.createElement('col')));
          table.insertBefore(colgroup, table.firstChild);
        }
        const cols = Array.from(colgroup.children);
        let widths = null;
        const measure = () => ths.map(th => Math.max(44, Math.ceil(th.getBoundingClientRect().width)));
        const apply = () => {
          if (!widths) {
            table.style.tableLayout = '';
            cols.forEach(c => { c.style.width = ''; });
            return;
          }
          table.style.tableLayout = 'fixed';
          table.style.width = widths.reduce((a, b) => a + b, 0) + 'px';
          widths.forEach((w, i) => { if (cols[i]) cols[i].style.width = w + 'px'; });
        };
        ths.forEach((th, i) => {
          if (th.querySelector('.ca-col-grip')) return;
          th.style.position = 'relative';
          if (!th.style.paddingRight) th.style.paddingRight = '10px';
          const grip = document.createElement('span');
          grip.className = 'ca-col-grip';
          grip.setAttribute('role', 'separator');
          grip.setAttribute('aria-orientation', 'vertical');
          grip.setAttribute('aria-label', 'Resize column. Drag, or double-click to reset.');
          grip.title = 'Drag to resize. Double-click to reset.';
          grip.style.cssText = 'position:absolute;top:0;right:0;bottom:0;width:10px;cursor:col-resize;touch-action:none;z-index:12;display:flex;align-items:center;justify-content:flex-end;';
          const line = document.createElement('span');
          line.style.cssText = 'display:block;width:2px;height:58%;margin-right:1px;border-radius:1px;background:var(--text-muted);opacity:0.7;';
          grip.appendChild(line);
          let drag = null;
          grip.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (!widths) widths = measure();
            grip.setPointerCapture(e.pointerId);
            drag = { x: e.clientX, w: widths[i] };
          });
          grip.addEventListener('pointermove', (e) => {
            if (!drag || !widths) return;
            const next = Math.max(44, Math.round(drag.w + e.clientX - drag.x));
            if (next === widths[i]) return;
            widths[i] = next;
            apply();
          });
          const end = (e) => {
            if (!drag) return;
            drag = null;
            if (grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId);
          };
          grip.addEventListener('pointerup', end);
          grip.addEventListener('pointercancel', end);
          grip.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            widths = null;
            table.style.width = '';
            apply();
          });
          grip.addEventListener('click', (e) => e.stopPropagation());
          th.appendChild(grip);
        });
      })();

      // The star table (Sam, 2026-12-16: "a separate table to the cobi dash that explains the current star calcs
      // and the college stars"). Two tables under the College Activity table: each star, what it takes, its cut
      // score and how many colleges earn it today; then each college's stars. Every college statewide, not the
      // filtered set, so the counts agree with the first table. Team only, like the column.
      (function renderStarTables() {
        if (!hasJst) return;
        const table = document.getElementById('collegeActivityTable');
        if (!table || document.getElementById('caStarTables')) return;
        const all = (window.COLLEGE_ACTIVITY_DATA || []).filter(r => r && r.college);
        const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const th = 'padding:0.35rem 0.5rem;text-align:center;font-size:0.72rem;font-weight:400;color:var(--seal-blue-text);background:var(--lib-head-bg);';
        const td = 'padding:0.3rem 0.5rem;font-size:0.72rem;color:var(--text-body);border-bottom:1px solid var(--border);vertical-align:top;';
        const word = v => (v === true ? 'Met' : (v === false ? 'Not yet' : 'Not measured'));
        const tally = pred => {
          let met = 0, unread = 0;
          all.forEach(r => { const v = pred(r); if (v === true) met++; else if (v == null) unread++; });
          return { met, unread };
        };
        const m = r => goalsMet(r);
        const sd = r => starDoors(r);
        const doorList = DOORS.map(k => k.label.toLowerCase() + ' ' + k.bar + '+' + (k.unmeasured ? ' (not measured yet)' : '')).join('; ');
        const STARS = [
          { n: 1, name: 'Goal 1, JSTs uploaded', takes: 'JSTs uploaded to MAP for reported veterans', cut: GOAL_JST_BAR + '% of reported veterans', pred: r => m(r).jst },
          { n: 2, name: 'Goal 2, course credit only', takes: 'Basic training earns course credit by default, with no area or elective credit in the mix', cut: 'Course credit only', pred: r => m(r).course },
          { n: 3, name: 'Goal 3, credit delivered', takes: 'Units transcribed, out of the units MAP counts the college\'s students as eligible for', cut: GOAL_DELIVERED_BAR + '% of eligible units', pred: r => m(r).delivered },
          { n: 4, name: 'Credit through four doors', takes: 'Credit offered through four of five doors: ' + doorList + '. AP and IB are left out.', cut: STAR4_DOORS + ' of ' + DOORS.length + ' doors', pred: r => (sd(r) ? sd(r).star4 : null) },
          { n: 5, name: 'Credit delivered through two doors', takes: 'Star four, plus credit transcribed to students through two or more of the doors', cut: STAR5_TX_DOORS + '+ doors and ' + STAR5_UNITS + '+ units', pred: r => (sd(r) ? sd(r).star5 : null) }
        ];
        const sec = document.createElement('section');
        sec.id = 'caStarTables';
        sec.setAttribute('aria-labelledby', 'caStarTablesHead');
        sec.style.cssText = 'margin-top:1.25rem;';
        let h = '<h2 id="caStarTablesHead" style="font-size:0.95rem;color:var(--text-strong);margin:0 0 0.25rem;">How the stars are counted</h2>'
          + '<p style="font-size:0.75rem;color:var(--text-muted);margin:0 0 0.5rem;max-width:var(--cpl-measure,none);">The MAP team sees these stars here only; colleges do not see them yet. '
          + 'The first three stars are the Veteran Sprint goals. ' + all.length + ' colleges are counted.'
          + (hasStarDoors ? '' : ' Stars four and five are not measured until the nightly run reads each college\'s doors.') + '</p>'
          + '<div role="region" aria-label="How the stars are counted" tabindex="0" style="overflow-x:auto;">'
          + '<table class="ca-star-rules" style="width:100%;border-collapse:collapse;table-layout:fixed;">'
          + '<colgroup><col style="width:4rem"><col style="width:22%"><col><col style="width:16%"><col style="width:12%"></colgroup>'
          + '<thead><tr><th scope="col" style="' + th + '">Star</th><th scope="col" style="' + th + '">Name</th><th scope="col" style="' + th + '">What it takes</th>'
          + '<th scope="col" style="' + th + '">Cut score</th><th scope="col" style="' + th + '">Colleges today</th></tr></thead><tbody>';
        STARS.forEach(st => {
          const t = tally(st.pred);
          const today = (st.n > 3 && !hasStarDoors) ? 'Not measured' : t.met.toLocaleString() + (t.unread ? ' (' + t.unread + ' not measured)' : '');
          h += '<tr><td style="' + td + '">' + st.n + '</td><td style="' + td + '">' + esc(st.name) + '</td><td style="' + td + '">' + esc(st.takes) + '</td>'
            + '<td style="' + td + '">' + esc(st.cut) + '</td><td class="ca-star-today" data-star="' + st.n + '" style="' + td + '">' + today + '</td></tr>';
        });
        h += '</tbody></table></div>';
        const rows = all.slice().sort((a, b) => starCount(b) - starCount(a) || String(a.college).localeCompare(String(b.college)));
        h += '<h2 style="font-size:0.95rem;color:var(--text-strong);margin:1rem 0 0.25rem;">Each college\'s stars</h2>'
          + '<div role="region" aria-label="Each college\'s stars" tabindex="0" style="overflow:auto;max-height:28rem;">'
          + '<table class="ca-star-colleges" style="width:100%;border-collapse:collapse;table-layout:fixed;">'
          + '<colgroup><col style="width:26%"><col style="width:7%"><col><col><col><col><col><col style="width:9%"><col style="width:9%"></colgroup>'
          + '<thead style="position:sticky;top:0;background:var(--lib-head-bg);"><tr><th scope="col" style="' + th + '">College</th><th scope="col" style="' + th + '">Stars</th>'
          + STARS.map(st => '<th scope="col" style="' + th + '" title="' + escAttr(st.name) + '">Star ' + st.n + '</th>').join('')
          + '<th scope="col" style="' + th + '">Doors open</th><th scope="col" style="' + th + '">Units by door</th></tr></thead><tbody>';
        rows.forEach(r => {
          const d = hasStarDoors ? sd(r) : null;
          const noRecords = hasStarDoors && !d;
          h += '<tr><th scope="row" style="' + td + 'font-weight:600;">' + esc(r.college) + '</th><td style="' + td + '">' + starCount(r) + ' of 5</td>'
            + STARS.map(st => {
              const v = (st.n > 3 && noRecords) || (st.n === 5 && d && d.noRecords) ? 'No MAP student records' : word(st.pred(r));
              const col = v === 'Met' ? 'var(--text-strong);font-weight:600' : 'var(--text-muted)';
              return '<td style="' + td + 'color:' + col + ';">' + v + '</td>';
            }).join('')
            + '<td style="' + td + '">' + (d ? d.open.length + ' of ' + DOORS.length : '') + '</td>'
            + '<td style="' + td + '">' + (d ? (d.noRecords ? 'No MAP student records' : Math.round(d.units).toLocaleString()) : '') + '</td></tr>';
        });
        h += '</tbody></table></div>';
        sec.innerHTML = h;
        // After the legend row under the table, so the table, its legend and then the star tables read in order.
        const legendEl = document.getElementById('caStarLegend');
        const host = (legendEl && legendEl.parentElement && legendEl.parentElement.contains(table) ? null : legendEl && legendEl.parentElement) || table.parentElement;
        host.insertAdjacentElement('afterend', sec);
        starSort(sec.querySelector('table.ca-star-colleges'));
      })();

      // Each college's stars sorts in three clicks a column, as the other tables do (Sam, 2026-12-16): high to low,
      // low to high, then no sort, where the rows return to the order they were built in. The header is a real
      // button; one small arrow shows on the sorted column, and aria-sort sits on its <th> only. Never stored.
      function starSort(table) {
        if (!table || !table.tHead) return;
        const tbody = table.tBodies[0];
        Array.from(tbody.rows).forEach((r, i) => { r._caO = i; });
        const ths = Array.from(table.tHead.rows[0].cells);
        const keyOf = text => {
          const t = String(text).trim();
          const m = /^-?[\d,]+(\.\d+)?/.exec(t);
          return m ? { n: parseFloat(m[0].replace(/,/g, '')) } : (t === '' ? { n: -Infinity } : { t: t.toLowerCase() });
        };
        const cmp = (a, b) => (a.n != null && b.n != null) ? a.n - b.n
          : (a.n != null ? 1 : (b.n != null ? -1 : (a.t < b.t ? -1 : (a.t > b.t ? 1 : 0))));
        let at = -1, dir = 0;
        const label = (th, i) => {
          const word = th.querySelector('.ca-word').textContent;
          const next = i !== at ? 'high to low' : (dir < 0 ? 'low to high' : '');
          th.querySelector('button').setAttribute('aria-label', next ? 'Sort by ' + word + ', ' + next : 'Clear the sort on ' + word);
        };
        ths.forEach((th, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ca-sort';
          const w = document.createElement('span');
          w.className = 'ca-word';
          w.textContent = th.textContent.trim();
          b.appendChild(w);
          th.textContent = '';
          th.appendChild(b);
          b.addEventListener('click', () => {
            if (at !== i) { at = i; dir = -1; } else if (dir < 0) dir = 1; else { at = -1; dir = 0; }
            const rows = Array.from(tbody.rows);
            if (at < 0) rows.sort((x, y) => x._caO - y._caO);
            else rows.sort((x, y) => dir * cmp(keyOf(x.cells[at].textContent), keyOf(y.cells[at].textContent)) || x._caO - y._caO);
            rows.forEach(r => tbody.appendChild(r));
            ths.forEach((h, j) => {
              const old = h.querySelector('.ca-dir');
              if (old) old.remove();
              if (j === at) {
                h.setAttribute('aria-sort', dir < 0 ? 'descending' : 'ascending');
                const a = document.createElement('span');
                a.className = 'ca-dir';
                a.setAttribute('aria-hidden', 'true');
                a.textContent = dir < 0 ? '\u25BC' : '\u25B2';
                h.querySelector('button').appendChild(a);
              } else h.removeAttribute('aria-sort');
              label(h, j);
            });
          });
          label(th, i);
        });
      }

      applyFilters();
    })();
