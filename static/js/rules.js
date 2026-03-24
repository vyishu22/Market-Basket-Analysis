/* ═══════════════════════════════════════════════════════════
   rules.js — Association rules table, scatter chart, filters
═══════════════════════════════════════════════════════════ */
'use strict';

/* ── Slider labels ───────────────────────────────────────── */
function updateSliders() {
  document.getElementById('minSupportVal').textContent =
    (parseInt(document.getElementById('minSupport').value) / 100).toFixed(2);
  document.getElementById('minConfidenceVal').textContent =
    (parseInt(document.getElementById('minConfidence').value) / 100).toFixed(2);
  document.getElementById('minLiftVal').textContent =
    (parseInt(document.getElementById('minLift').value) / 100).toFixed(2);
}

/* ── Run Apriori via API ─────────────────────────────────── */
async function runApriori() {
  document.getElementById('loadingWrap').style.display = '';

  const payload = {
    min_support:    parseInt(document.getElementById('minSupport').value)    / 100,
    min_confidence: parseInt(document.getElementById('minConfidence').value) / 100,
    min_lift:       parseInt(document.getElementById('minLift').value)       / 100,
  };

  try {
    // Auto-load sample if nothing loaded
    const status = await (await fetch('/api/status')).json();
    if (!status.loaded) {
      await fetch('/api/sample', { method: 'POST' });
    }

    const data = await apiFetch('/api/apriori', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    renderSummary(data.summary);
    renderItemsets(data.frequent_itemsets);
    renderRules(data.association_rules);
    renderScatter(data.association_rules);
    refreshStatusBadge();

    ['rulesSummary','scatterCard','itemsetsCard','rulesCard'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = '';
    });

  } catch (err) {
    showAlert('alertBox', 'danger', '⛔ ' + err.message);
  } finally {
    document.getElementById('loadingWrap').style.display = 'none';
  }
}

/* ── Summary KPI strip ───────────────────────────────────── */
function renderSummary(s) {
  document.getElementById('sumTxn').textContent      = s.total_transactions;
  document.getElementById('sumItemsets').textContent = s.frequent_itemsets;
  document.getElementById('sumRules').textContent    = s.association_rules;
  document.getElementById('itemsetCount').textContent = s.frequent_itemsets;
  document.getElementById('rulesCount').textContent   = s.association_rules;
}

/* ── Frequent Itemsets table ─────────────────────────────── */
function renderItemsets(itemsets) {
  if (!itemsets.length) {
    document.getElementById('itemsetsTable').innerHTML =
      '<div style="padding:20px;text-align:center;color:var(--text3)">No frequent itemsets found. Lower the support threshold.</div>';
    return;
  }
  let html = `<table><thead><tr>
    <th>#</th><th>Itemset</th><th>Length</th><th>Support</th><th>Count</th>
  </tr></thead><tbody>`;

  itemsets.slice(0, 40).forEach((fs, i) => {
    const pct = (fs.support * 100).toFixed(1);
    html += `<tr>
      <td class="td-mono">${i + 1}</td>
      <td>${fs.itemset.map(x => `<span class="item-pill">${x}</span>`).join('')}</td>
      <td><span class="metric-badge metric-lift">${fs.length}</span></td>
      <td>
        <span class="metric-badge metric-sup">${pct}%</span>
        <div class="progress-bar-wrap" style="width:80px;display:inline-block;margin-left:8px;vertical-align:middle">
          <div class="progress-bar" style="width:${pct}%;background:var(--accent)"></div>
        </div>
      </td>
      <td class="td-mono">${fs.count}</td>
    </tr>`;
  });
  html += '</tbody></table>';
  document.getElementById('itemsetsTable').innerHTML = html;
}

/* ── Association Rules table ─────────────────────────────── */
function renderRules(rules) {
  if (!rules.length) {
    document.getElementById('rulesTable').innerHTML =
      '<div style="padding:20px;text-align:center;color:var(--text3)">No rules found. Lower the confidence threshold.</div>';
    return;
  }
  let html = `<table><thead><tr>
    <th>#</th><th>Antecedents</th><th></th><th>Consequents</th>
    <th>Support</th><th>Confidence</th><th>Lift</th><th>Conviction</th>
  </tr></thead><tbody>`;

  rules.slice(0, 50).forEach((r, i) => {
    const confPct = (r.confidence * 100).toFixed(1);
    const liftColor = r.lift >= 2 ? 'metric-lift' : r.lift >= 1.5 ? 'metric-conf' : 'metric-sup';
    html += `<tr>
      <td class="td-mono">${i + 1}</td>
      <td>${r.antecedents.map(x => `<span class="item-pill">${x}</span>`).join('')}</td>
      <td><span class="rule-arrow">⟹</span></td>
      <td>${r.consequents.map(x => `<span class="item-pill">${x}</span>`).join('')}</td>
      <td><span class="metric-badge metric-sup">${(r.support * 100).toFixed(1)}%</span></td>
      <td>
        <span class="metric-badge metric-conf">${confPct}%</span>
        <div class="progress-bar-wrap" style="width:60px;display:inline-block;margin-left:6px;vertical-align:middle">
          <div class="progress-bar" style="width:${confPct}%;background:var(--green)"></div>
        </div>
      </td>
      <td><span class="metric-badge ${liftColor}">${r.lift.toFixed(2)}</span></td>
      <td class="td-mono" style="color:var(--text3)">${r.conviction === 9999 ? '∞' : r.conviction.toFixed(2)}</td>
    </tr>`;
  });
  html += '</tbody></table>';
  document.getElementById('rulesTable').innerHTML = html;
}

/* ── Bubble Scatter ──────────────────────────────────────── */
function renderScatter(rules) {
  destroyChart('chartScatter');
  if (!rules.length) return;

  const points = rules.map(r => ({
    x: +(r.support    * 100).toFixed(2),
    y: +(r.confidence * 100).toFixed(2),
    r: Math.max(5, Math.min(r.lift * 7, 30)),
    label: r.rule_str,
  }));

  const tc = getComputedStyle(document.documentElement).getPropertyValue('--text2').trim();
  const gc = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();

  const ctx = document.getElementById('chartScatter').getContext('2d');
  registerChart('chartScatter', new Chart(ctx, {
    type: 'bubble',
    data: {
      datasets: [{
        data: points,
        backgroundColor: paletteAlpha('#3b82f6', .55),
        borderColor: '#3b82f6', borderWidth: 1,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const d = ctx.raw;
              return [
                `Rule: ${d.label}`,
                `Support: ${d.x}%`,
                `Confidence: ${d.y}%`,
                `Lift: ${(d.r / 7).toFixed(2)}`,
              ];
            },
          },
        },
      },
      scales: {
        x: { title: { display: true, text: 'Support (%)', color: tc },
             ticks: { color: tc }, grid: { color: gc } },
        y: { title: { display: true, text: 'Confidence (%)', color: tc },
             ticks: { color: tc }, grid: { color: gc } },
      },
    },
  }));
}

/* ── Auto-run on page load ───────────────────────────────── */
window.addEventListener('load', () => {
  updateSliders();
  runApriori();
});
