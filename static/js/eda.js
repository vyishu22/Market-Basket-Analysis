/* ═══════════════════════════════════════════════════════════
   eda.js — EDA Dashboard charts and heatmap rendering
═══════════════════════════════════════════════════════════ */
'use strict';

(async function init() {
  document.getElementById('loadingWrap').style.display = '';

  try {
    // Auto-load sample if nothing loaded
    const status = await (await fetch('/api/status')).json();
    if (!status.loaded) {
      await fetch('/api/sample', { method: 'POST' });
    }

    const data = await apiFetch('/api/eda');
    if (data.error) {
      showAlert('alertBox', 'warning', '⚠️ ' + data.error);
      return;
    }

    renderKPI(data.stats);
    renderTopItems(data.top_items);
    renderPie(data.top_items);
    renderBasket(data.basket_dist);
    renderTrend(data.item_trend);
    renderHeatmap(data.cooccurrence);
  } catch (err) {
    showAlert('alertBox', 'danger', '⛔ ' + err.message);
  } finally {
    document.getElementById('loadingWrap').style.display = 'none';
  }
})();

/* ── KPI Cards ───────────────────────────────────────────── */
function renderKPI(s) {
  document.getElementById('kpiGrid').innerHTML = `
    <div class="kpi-card blue">
      <div class="kpi-icon">🧾</div>
      <div class="kpi-label">Total Transactions</div>
      <div class="kpi-value">${s.total_transactions}</div>
      <div class="kpi-meta">full dataset</div>
    </div>
    <div class="kpi-card green">
      <div class="kpi-icon">⭐</div>
      <div class="kpi-label">Most Frequent Item</div>
      <div class="kpi-value kpi-sm">${s.most_frequent_item}</div>
      <div class="kpi-meta">${s.top_item_count} / ${s.total_transactions} transactions</div>
    </div>
    <div class="kpi-card purple">
      <div class="kpi-icon">🛒</div>
      <div class="kpi-label">Avg Basket Size</div>
      <div class="kpi-value">${s.avg_basket_size}</div>
      <div class="kpi-meta">items per transaction</div>
    </div>
    <div class="kpi-card orange">
      <div class="kpi-icon">🏷️</div>
      <div class="kpi-label">Unique Items</div>
      <div class="kpi-value">${s.unique_items}</div>
      <div class="kpi-meta">distinct products</div>
    </div>
  `;
}

/* ── Bar: Top Items ──────────────────────────────────────── */
function renderTopItems({ labels, counts }) {
  destroyChart('chartTopItems');
  const ctx = document.getElementById('chartTopItems').getContext('2d');
  const opts = baseChartOpts('Item', 'Count');
  registerChart('chartTopItems', new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: PALETTE.map(c => paletteAlpha(c, .75)),
        borderColor:     PALETTE,
        borderWidth: 2,
        borderRadius: 6,
      }],
    },
    options: opts,
  }));
}

/* ── Doughnut: Item Contribution ─────────────────────────── */
function renderPie({ labels, counts }) {
  destroyChart('chartPie');
  const ctx = document.getElementById('chartPie').getContext('2d');
  const tc = getComputedStyle(document.documentElement).getPropertyValue('--text2').trim();
  registerChart('chartPie', new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data: counts, backgroundColor: PALETTE, borderWidth: 0, hoverOffset: 8 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: tc, font: { size: 11 }, boxWidth: 12, padding: 10 },
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              return `${ctx.label}: ${ctx.raw} (${((ctx.raw / total) * 100).toFixed(1)}%)`;
            },
          },
        },
      },
    },
  }));
}

/* ── Bar: Basket Distribution ────────────────────────────── */
function renderBasket({ labels, counts }) {
  destroyChart('chartBasket');
  const ctx = document.getElementById('chartBasket').getContext('2d');
  const opts = baseChartOpts('Basket Size', 'Frequency');
  registerChart('chartBasket', new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels.map(l => `${l} items`),
      datasets: [{
        data: counts,
        backgroundColor: paletteAlpha('#8b5cf6', .7),
        borderColor: '#8b5cf6',
        borderWidth: 2, borderRadius: 6,
      }],
    },
    options: opts,
  }));
}

/* ── Line: Item Frequency Trend ──────────────────────────── */
function renderTrend({ labels, counts }) {
  destroyChart('chartTrend');
  const ctx = document.getElementById('chartTrend').getContext('2d');
  const opts = baseChartOpts('Item', 'Count');
  registerChart('chartTrend', new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data: counts,
        borderColor: '#06b6d4',
        backgroundColor: paletteAlpha('#06b6d4', .08),
        borderWidth: 2, fill: true, tension: .4,
        pointBackgroundColor: '#06b6d4', pointRadius: 4,
      }],
    },
    options: opts,
  }));
}

/* ── Co-occurrence Heatmap ───────────────────────────────── */
function renderHeatmap({ items, matrix }) {
  const n = matrix[0]?.reduce((a, b) => a + b, 0) || 1;
  let html = '<table class="heatmap-table"><thead><tr><th></th>';
  items.forEach(i => { html += `<th>${i}</th>`; });
  html += '</tr></thead><tbody>';

  matrix.forEach((row, ri) => {
    html += `<tr><th>${items[ri]}</th>`;
    row.forEach((val, ci) => {
      if (ri === ci) {
        html += `<td style="color:var(--text3)">—</td>`;
      } else {
        const intensity = Math.min(val / Math.max(...row.filter((_, i) => i !== ri)), 1);
        const bg  = `rgba(59,130,246,${(intensity * .8).toFixed(2)})`;
        const col = intensity > .4 ? '#fff' : 'var(--text2)';
        html += `<td style="background:${bg};color:${col}">${val}</td>`;
      }
    });
    html += '</tr>';
  });
  html += '</tbody></table>';
  document.getElementById('heatmapWrap').innerHTML = html;
}
