/* ═══════════════════════════════════════════════════════════
   recommendation.js — Product recommendation engine UI
═══════════════════════════════════════════════════════════ */
'use strict';

const ITEM_ICONS = {
  Milk:'🥛', Bread:'🍞', Butter:'🧈', Beer:'🍺', Diapers:'🍼',
  Eggs:'🥚', Chips:'🍟', Wipes:'🧻', Coffee:'☕', Tea:'🍵',
  Cheese:'🧀', Yogurt:'🫙', Juice:'🍊', Water:'💧', Wine:'🍷',
  Pasta:'🍝', Rice:'🍚', Sugar:'🫙', Salt:'🧂', Oil:'🫙',
};
const defaultIcon = '🛍️';

/* ── Bootstrap: load items list ──────────────────────────── */
(async function init() {
  try {
    // Auto-run Apriori if needed
    const status = await (await fetch('/api/status')).json();

    if (!status.loaded) {
      await fetch('/api/sample', { method: 'POST' });
    }
    if (!status.rules_ready) {
      await apiFetch('/api/apriori', {
        method: 'POST',
        body: JSON.stringify({ min_support: 0.20, min_confidence: 0.50, min_lift: 1.0 }),
      });
    }

    // Refresh status to get items
    const s2 = await (await fetch('/api/status')).json();
    const sel = document.getElementById('recItemSelect');
    s2.items.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = `${ITEM_ICONS[item] || defaultIcon} ${item}`;
      sel.appendChild(opt);
    });
  } catch (err) {
    showAlert('alertBox', 'danger', '⛔ ' + err.message);
  }
})();

/* ── Get recommendations ─────────────────────────────────── */
async function getRecommendations() {
  const item = document.getElementById('recItemSelect').value;
  if (!item) {
    document.getElementById('recResults').innerHTML = '';
    return;
  }

  document.getElementById('loadingWrap').style.display = '';
  document.getElementById('recResults').innerHTML = '';

  try {
    const data = await apiFetch('/api/recommend', {
      method: 'POST',
      body: JSON.stringify({ item }),
    });

    document.getElementById('loadingWrap').style.display = 'none';
    renderRecs(data);
  } catch (err) {
    document.getElementById('loadingWrap').style.display = 'none';
    showAlert('alertBox', 'warning', '⚠️ ' + err.message);
  }
}

/* ── Render recommendations ──────────────────────────────── */
function renderRecs({ item, recommendations }) {
  if (!recommendations.length) {
    document.getElementById('recResults').innerHTML =
      `<div class="alert alert-info">ℹ️ No associations found for <strong>${item}</strong>. Try lowering thresholds on the <a href="/rules">Rules page</a>.</div>`;
    return;
  }

  let html = `<div class="card">
    <div class="card-title">
      Customers who bought
      <span style="color:var(--accent)">${ITEM_ICONS[item] || defaultIcon} ${item}</span>
      also bought:
    </div>
    <div class="rec-grid">`;

  recommendations.forEach(r => {
    const icon = ITEM_ICONS[r.item] || defaultIcon;
    const confColor = r.confidence >= .8 ? 'var(--green)' : r.confidence >= .6 ? 'var(--accent)' : 'var(--text2)';
    const liftColor = r.lift >= 2 ? 'var(--accent3)' : r.lift >= 1.5 ? 'var(--orange)' : 'var(--text3)';
    html += `<div class="rec-card">
      <div class="rec-icon">${icon}</div>
      <div class="rec-name">${r.item}</div>
      <div class="rec-metric">Confidence: <span style="color:${confColor};font-weight:600">${(r.confidence * 100).toFixed(0)}%</span></div>
      <div class="rec-metric">Lift: <span style="color:${liftColor};font-weight:600">${r.lift.toFixed(2)}</span></div>
      <div class="rec-metric">Support: <span style="color:var(--text2)">${(r.support * 100).toFixed(1)}%</span></div>
    </div>`;
  });

  html += '</div>';

  // Rule detail table
  html += `<div class="divider"></div>
  <div style="font-size:13px;font-weight:600;margin-bottom:10px">Matched Rules</div>
  <div class="table-wrap">
  <table><thead><tr>
    <th>Rule</th><th>Support</th><th>Confidence</th><th>Lift</th>
  </tr></thead><tbody>`;
  recommendations.forEach(r => {
    html += `<tr>
      <td style="font-size:12px">${r.rule}</td>
      <td><span class="metric-badge metric-sup">${(r.support*100).toFixed(1)}%</span></td>
      <td><span class="metric-badge metric-conf">${(r.confidence*100).toFixed(1)}%</span></td>
      <td><span class="metric-badge metric-lift">${r.lift.toFixed(2)}</span></td>
    </tr>`;
  });
  html += '</tbody></table></div></div>';

  document.getElementById('recResults').innerHTML = html;
}
