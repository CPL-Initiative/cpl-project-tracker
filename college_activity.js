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
          + 'color:var(--cobalt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;';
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
          + '.ca-card .ca-standing-filter:hover,.ca-card #caNoDefaultClear:hover,.ca-card #caCustomReportBtn:hover,'
          + '.ca-card #exportExcelBtn:hover{text-decoration-thickness:2px !important;}'
          + '.ca-card .ca-standing-filter:focus-visible,.ca-card #caNoDefaultClear:focus-visible,'
          + '.ca-card #caCustomReportBtn:focus-visible,.ca-card #exportExcelBtn:focus-visible{outline:2px solid var(--cobalt);outline-offset:2px;}';
        document.head.appendChild(st);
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
        // Blue for gold, like the other dash tables' total rows (Sam, 2026-12-16).
        const sc = standingCounts(filteredData);
        const standingTotal = STANDINGS.map(k => sc[k.key] + ' ' + k.short).join('<br>');
        totalsRow.innerHTML = `<tr style="background:var(--lib-head-bg);">
          <td style="${s}text-align:center;" colspan="2">
            <span style="font-size:0.63rem;color:var(--seal-blue-text);font-weight:700;">${filteredData.length}</span>
          </td>
          <td style="${s}text-align:left;color:var(--seal-blue-text);">Totals</td>
          <td style="${s}text-align:left;font-size:0.6rem;color:${MUTED};">${filteredData.length} colleges</td>
          <td style="${s}">${fmtN(sums.students)}</td>
          ${vetsJstTotal}
          <td class="ca-default-credit-total" style="${s}text-align:center;font-weight:400;font-size:0.6rem;white-space:normal;line-height:1.35;" title="${escAttr(STANDINGS.map(k => k.label + ': ' + sc[k.key]).join('. '))}">${standingTotal}</td>
          <td style="${s}">${fmtN(sums.working_adults)}</td>
          <td style="${s}">${fmtN(sums.apprentices)}</td>
          <td style="${s}">${fmtU(sums.eligible_units)}</td>
          <td style="${s}">${fmtU(sums.transcribed_units)}</td>
          <td style="${s}">${fmtN(sums.exhibits)}</td>
          <td style="${s}">${fmtN(sums.credit_recs)}</td>
          <td style="${s}">${discCount}</td>
          <td style="${s}">${fmtD(sums.savings)}</td>
          <td style="${s}">${fmtD(sums.year_impact)}</td>
          <td style="${s}text-align:center;" colspan="3"></td>
        </tr>`;
      }

      // Default military credit (Sam 2026-12-06 source; column and filter chip
      // Sam 2026-12-10). Source: map_dash_student_totals_daily, fields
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
      // Where a college stands on default credit for basic training (Sam, 2026-12-16: "clearly reflect each
      // college's standing on the row (and in the Excel export / filter) ... so outreach staff can see where each
      // college stands and how to help"). One function for the row, the filter, the totals row and the export:
      //   course         a default that gives units for a course: Veteran Sprint Goal 2 met
      //   area_elective  area or elective units and no course: the traditional way
      //   not            no default set up yet (the existing flag, with its stale-row guard)
      //   unknown        no reading, a stale row, or a default MAP shows with no units by kind
      // The units by kind come from default_spec_course, _area and _elective, or from the kinds on
      // default_credit_detail where the record carries only those.
      const STANDINGS = [
        { key: 'course', label: 'Course credit', short: 'course credit', help: 'Course credit: the default gives units for a course. Veteran Sprint Goal 2 is met.' },
        { key: 'area_elective', label: 'Area or elective only', short: 'area or elective only', help: 'Area or elective only: the default gives area or elective units and no course, the traditional way.' },
        { key: 'not', label: 'Not set up yet', short: 'not set up yet', help: 'Not set up yet: the college has JST students and no default credit in MAP.' }
      ];
      const STANDING_LABEL = { course: 'Course credit', area_elective: 'Area or elective only', not: 'Not set up yet', unknown: 'Not known' };
      function defaultCreditStanding(row) {
        const st = defaultCreditState(row);
        if (st === 'not') return 'not';
        if (st !== 'set') return 'unknown';
        const pos = v => typeof v === 'number' && v > 0;
        const detail = Array.isArray(row.default_credit_detail) ? row.default_credit_detail.filter(d => d && pos(d.units)) : [];
        const has = kind => pos(row['default_spec_' + kind]) || detail.some(d => d.kind === kind);
        if (has('course')) return 'course';
        if (has('area') || has('elective')) return 'area_elective';
        return 'unknown';
      }
      function standingCounts(rows) {
        const n = { course: 0, area_elective: 0, not: 0, unknown: 0 };
        rows.forEach(r => { n[defaultCreditStanding(r)] += 1; });
        return n;
      }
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
          const title = known ? escAttr(STANDINGS.find(k => k.key === standing).help) + ' Default: ' + words : words;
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
      // The standing filter (Sam, 2026-12-16): one underlined word per standing, each with its count, like the
      // controls on the other dash tables. One standing at a time; a second click on it, or "Clear filter",
      // shows every college again. Nothing is stored, so a visit starts with no filter. The chip the template
      // has carried since 2026-12-10 is the "Not set up yet" word; the others are drawn here where a page built
      // before today lacks them.
      const allStandingCounts = standingCounts(allData);
      let standingFilter = null;
      const noDefaultChip = document.getElementById('caNoDefaultChip');
      const CHIP_IDS = { course: 'caStandingCourseChip', area_elective: 'caStandingAreaChip', not: 'caNoDefaultChip' };
      const WORD_CSS = 'min-height:24px;padding:2px 0;margin:0 0.5rem 0 0;font-size:0.75rem;line-height:1.35;background:none;border:0;'
        + 'border-radius:0;box-shadow:none;cursor:pointer;text-decoration:underline;text-underline-offset:3px;';
      const standingChips = {};
      if (noDefaultChip) {
        STANDINGS.forEach(k => {
          let chip = document.getElementById(CHIP_IDS[k.key]);
          if (!chip) {
            chip = document.createElement('button');
            chip.type = 'button';
            chip.id = CHIP_IDS[k.key];
            noDefaultChip.insertAdjacentElement('beforebegin', chip);
          }
          chip.className = 'ca-standing-filter';
          chip.setAttribute('data-standing', k.key);
          chip.title = k.help;
          standingChips[k.key] = chip;
        });
        if (!document.getElementById('caStandingLabel')) {
          const lab = document.createElement('span');
          lab.id = 'caStandingLabel';
          lab.textContent = 'Default credit standing:';
          lab.style.cssText = 'font-size:0.75rem;color:var(--text-muted);margin-right:0.2rem;';
          standingChips.course.insertAdjacentElement('beforebegin', lab);
        }
      }
      function syncNoDefaultChip() {
        if (!noDefaultChip) return;
        STANDINGS.forEach(k => {
          const chip = standingChips[k.key], on = standingFilter === k.key, n = allStandingCounts[k.key];
          chip.setAttribute('aria-pressed', on ? 'true' : 'false');
          chip.textContent = k.label + ': ' + n + (n === 1 ? ' college' : ' colleges');
          chip.style.cssText = WORD_CSS + 'color:' + (on ? 'var(--text-strong)' : 'var(--cobalt)') + ';font-weight:' + (on ? '700' : '600')
            + ';text-decoration-thickness:' + (on ? '2px' : '1px') + ';';
        });
        // A filter that is on says so beside the words and can be cleared there (Sam, 2026-12-16: "any filter chip
        // needs a visible way to clear it"). The control is drawn here, so a page built before that day has it too.
        let clear = document.getElementById('caNoDefaultClear');
        if (!clear) {
          clear = document.createElement('button');
          clear.type = 'button';
          clear.id = 'caNoDefaultClear';
          clear.textContent = 'Clear filter';
          clear.style.cssText = WORD_CSS + 'font-weight:600;color:var(--cobalt);text-decoration-thickness:1px;';
          clear.addEventListener('click', () => {
            const was = standingFilter; standingFilter = null; syncNoDefaultChip(); applyFilters();
            (standingChips[was] || noDefaultChip).focus();
          });
          noDefaultChip.insertAdjacentElement('afterend', clear);
        }
        clear.hidden = !standingFilter;
      }

      // ── Render data rows ───────────────────────────────────────
      function renderTable() {
        tableBody.innerHTML = '';
        filteredData.forEach(row => {
          const tr = document.createElement('tr');
          tr.style.borderBottom = '1px solid var(--border)';
          const tc = tierColor(row.tier);
          const nc = row.tier === 'Leading' ? 'var(--text-strong)' : 'var(--text-body)';
          const brc = bc(row.trans_rate);
          const ev = getExhibitVals(row);

          const star = isStar(row)
            ? '<span title="' + (hasJst ? 'Veteran Star — JST ≥ 75% of reported veterans (Vets)' : 'MAP Star College (≥1 criterion)') + '">&#11088;</span>'
            : '';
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
              <span style="color:${tc};font-weight:700;border:1px solid ${tc};border-radius:2px;padding:0.02rem 0.2rem;font-size:0.55rem;text-transform:uppercase;letter-spacing:0.3px;">${row.tier}</span>
            </td>
            <td style="padding:0.2rem 0.2rem;text-align:center;font-size:0.7rem;">${star}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.68rem;color:${nc};white-space:nowrap;">${row.college}</td>
            <td style="padding:0.2rem 0.3rem;font-size:0.6rem;color:${MUTED};max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${row.district}">${row.district}</td>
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

        filteredData = allData.filter(row => {
          if (search && !row.college.toLowerCase().includes(search)) return false;
          if (tier && row.tier !== tier) return false;
          if (district && row.district !== district) return false;
          if (disc) {
            const cd = collegeDisciplineDetail[row.college];
            if (!cd || !cd[disc]) return false;
          }
          if (standingFilter && defaultCreditStanding(row) !== standingFilter) return false;
          return true;
        });

        if (sortKey) {
          filteredData.sort((a, b) => {
            let va = a[sortKey], vb = b[sortKey];
            if (sortKey === 'default_credit') {
              va = defaultCreditRank(a);
              vb = defaultCreditRank(b);
            } else if (sortKey === 'vstar') {
              va = isStar(a) ? 1 : 0;
              vb = isStar(b) ? 1 : 0;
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
        if (standingFilter) parts.push(STANDING_LABEL[standingFilter].replace(/[^a-zA-Z0-9]+/g, '_'));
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

      function exportData(format) {
        const disc = disciplineFilter.value;
        const rows = filteredData.map(r => {
          const ev = getExhibitVals(r);
          return {
            Tier: r.tier, College: r.college, District: r.district,
            Students: r.students,
            ...(hasJst ? { Vets: r.vets, JST: r.jst, 'JST %': r.jst_rate, 'Veteran Star': r.vstar ? 'Yes' : '' } : {}),
            'Default military credit': defaultCreditWords(r),
            'Default credit standing': STANDING_LABEL[defaultCreditStanding(r)],
            'Working Adults': r.working_adults,
            Apprentices: r.apprentices, 'Applied Units': Math.round(r.eligible_units),
            'Transcribed Units': Math.round(r.transcribed_units),
            Exhibits: ev.exhibits, 'Credit Recs': ev.credit_recs, Disciplines: ev.disciplines,
            Savings: r.savings, '20-Year Impact': r.year_impact,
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
      exportExcelBtn.addEventListener('click', () => exportData('excel'));

      // Every column sorts (Sam, 2026-12-16), and a sort only sorts: it sets sortKey and sortAsc and redraws, and
      // never touches a filter (tests/college_activity_sort_filters.test.js). A header whose column a page built
      // before that day left unsortable gets its key here.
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
        if (sortKey === newKey) sortAsc = !sortAsc;
        else { sortKey = newKey; sortAsc = (newKey === 'college' || newKey === 'district' || newKey === 'tier'); }
        headers.forEach(h => {
          const ind = h.querySelector('.sort-indicator');
          if (ind) ind.textContent = '';
          h.setAttribute('aria-sort', 'none');
        });
        const ind = header.querySelector('.sort-indicator');
        if (ind) ind.textContent = sortAsc ? ' ▲' : ' ▼';
        header.setAttribute('aria-sort', sortAsc ? 'ascending' : 'descending');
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
      if (!hasJst) {
        const vetsJstHeader = document.getElementById('caVetsJstHeader');
        if (vetsJstHeader) vetsJstHeader.style.display = 'none';
        const starLegend = document.getElementById('caStarLegend');
        if (starLegend) starLegend.textContent = 'MAP Star College (≥1 criterion)';
      }

      // Initial render (sorted by students desc)
      if (noDefaultChip) {
        STANDINGS.forEach(k => standingChips[k.key].addEventListener('click', (e) => {
          e.preventDefault();
          standingFilter = standingFilter === k.key ? null : k.key;
          syncNoDefaultChip();
          applyFilters();
        }));
      }
      syncNoDefaultChip();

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

      applyFilters();
    })();
