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
      const exportCSVBtn = document.getElementById('exportCSVBtn');
      const exportJSONBtn = document.getElementById('exportJSONBtn');
      const customReportBtn = document.getElementById('caCustomReportBtn');
      const headers = document.querySelectorAll('#collegeActivityTable th[data-sort]');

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
        totalsRow.innerHTML = `<tr style="background:rgba(201,168,76,0.08);">
          <td style="${s}text-align:center;" colspan="2">
            <span style="font-size:0.63rem;color:${GOLD};font-weight:700;">${filteredData.length}</span>
          </td>
          <td style="${s}text-align:left;color:${GOLD};">Totals</td>
          <td style="${s}text-align:left;font-size:0.6rem;color:${MUTED};">${filteredData.length} colleges</td>
          <td style="${s}">${fmtN(sums.students)}</td>
          ${vetsJstTotal}
          <td style="${s}text-align:center;color:${MUTED};font-weight:400;">${filteredData.filter(r => defaultCreditState(r) === 'not').length}</td>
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
      // highest and leads the list there; a dash ranks lowest.
      function defaultCreditRank(row) {
        const st = defaultCreditState(row);
        return st === 'not' ? 2 : (st === 'set' ? 1 : 0);
      }
      function defaultCreditCell(row) {
        const st = defaultCreditState(row);
        const base = 'padding:0.2rem 0.3rem;font-size:0.67rem;text-align:center;white-space:nowrap;';
        if (st === 'not') {
          return '<td class="ca-default-credit-cell" data-dc="not" style="' + base + 'color:var(--text-muted);">Not set up yet</td>';
        }
        if (st === 'set') {
          return '<td class="ca-default-credit-cell" data-dc="set" style="' + base + 'color:var(--text-body);">Set up</td>';
        }
        // The dash is hidden from a screen reader, which hears "Not known". The
        // words stay in flow (1px, clipped, never position:absolute): an absolute
        // span here escapes the table's scroll box and widened the phone page by
        // the table's width (measured at 390px).
        return '<td class="ca-default-credit-cell" data-dc="unknown" style="' + base + 'color:var(--text-muted);" title="Default military credit status is not known">'
          + '<span aria-hidden="true">—</span><span class="ca-dc-sr" style="display:inline-block;width:1px;height:1px;margin:-1px;'
          + 'overflow:hidden;clip-path:inset(50%);white-space:nowrap;vertical-align:top;">Not known</span></td>';
      }
      const noDefaultCount = allData.filter(r => defaultCreditState(r) === 'not').length;
      let noDefaultOnly = false;
      const noDefaultChip = document.getElementById('caNoDefaultChip');
      function syncNoDefaultChip() {
        if (!noDefaultChip) return;
        noDefaultChip.setAttribute('aria-pressed', noDefaultOnly ? 'true' : 'false');
        noDefaultChip.textContent = 'No default credit set up: ' + noDefaultCount + (noDefaultCount === 1 ? ' college' : ' colleges');
        noDefaultChip.style.background = noDefaultOnly ? 'var(--surface-muted)' : 'transparent';
        noDefaultChip.style.borderColor = 'var(--seal-blue-text)';
        noDefaultChip.style.color = 'var(--seal-blue-text)';
        noDefaultChip.style.boxShadow = noDefaultOnly ? 'inset 0 0 0 1px var(--seal-blue-text)' : 'none';
        noDefaultChip.style.fontWeight = noDefaultOnly ? '700' : '600';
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
          if (noDefaultOnly && defaultCreditState(row) !== 'not') return false;
          return true;
        });

        if (sortKey) {
          filteredData.sort((a, b) => {
            let va = a[sortKey], vb = b[sortKey];
            if (sortKey === 'default_credit') {
              va = defaultCreditRank(a);
              vb = defaultCreditRank(b);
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
            'Default military credit': defaultCreditState(r) === 'not' ? 'Not set up yet' : (defaultCreditState(r) === 'set' ? 'Set up' : '—'),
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
            hdr.map(h => { const v = r[h]; return typeof v === 'string' && v.includes(',') ? '"'+v+'"' : (v==null?'':v); }).join(',')
          )].join('\n');
        }
        function dl(blob, name) {
          const u = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u);
        }

        let fname;
        if (format === 'json') {
          fname = buildExportFilename('json');
          dl(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}), fname);
        } else if (format === 'csv') {
          fname = buildExportFilename('csv');
          dl(new Blob([toCSV()],{type:'text/csv'}), fname);
        } else if (format === 'excel' && typeof XLSX !== 'undefined') {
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
      exportCSVBtn.addEventListener('click', () => exportData('csv'));
      exportJSONBtn.addEventListener('click', () => exportData('json'));

      headers.forEach(header => {
        header.addEventListener('click', () => {
          const newKey = header.getAttribute('data-sort');
          if (sortKey === newKey) sortAsc = !sortAsc;
          else { sortKey = newKey; sortAsc = (newKey === 'college' || newKey === 'district' || newKey === 'tier'); }
          headers.forEach(h => h.querySelector('.sort-indicator').textContent = '');
          header.querySelector('.sort-indicator').textContent = sortAsc ? ' ▲' : ' ▼';
          applyFilters();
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
        noDefaultChip.addEventListener('click', (e) => {
          e.preventDefault();
          noDefaultOnly = !noDefaultOnly;
          syncNoDefaultChip();
          applyFilters();
        });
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
