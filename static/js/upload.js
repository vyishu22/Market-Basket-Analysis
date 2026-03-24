/* ═══════════════════════════════════════════════════════════
   upload.js — File upload & manual entry logic
═══════════════════════════════════════════════════════════ */
'use strict';

const dropZone = document.getElementById('dropZone');

/* ── Drag-and-drop ───────────────────────────────────────── */
['dragover','dragenter'].forEach(evt =>
  dropZone.addEventListener(evt, e => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  })
);
['dragleave','dragend'].forEach(evt =>
  dropZone.addEventListener(evt, () => dropZone.classList.remove('drag-over'))
);
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) uploadFile(file);
});

/* ── File picker ─────────────────────────────────────────── */
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) uploadFile(file);
}

/* ── Upload to API ───────────────────────────────────────── */
async function uploadFile(file) {
  if (!/\.(csv|txt)$/i.test(file.name)) {
    showAlert('alertBox', 'danger', '⛔ Invalid file type. Only .csv and .txt are supported.');
    return;
  }

  const bar   = document.getElementById('uploadBar');
  const prog  = document.getElementById('uploadProgress');
  const label = document.getElementById('uploadLabel');
  prog.style.display = '';

  // Animate fake progress
  let pct = 0;
  const tick = setInterval(() => {
    pct = Math.min(pct + 10, 85);
    bar.style.width = pct + '%';
    bar.style.background = 'linear-gradient(90deg,var(--accent),var(--accent2))';
  }, 80);

  try {
    const fd = new FormData();
    fd.append('file', file);
    const res  = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    clearInterval(tick);

    if (!res.ok) {
      bar.style.width = '100%'; bar.style.background = 'var(--red)';
      label.textContent = 'Error';
      showAlert('alertBox', 'danger', '⛔ ' + (data.error || 'Upload failed.'));
      return;
    }

    bar.style.width = '100%';
    label.textContent = 'Done!';
    showAlert('alertBox', 'success', `✅ Loaded ${data.total} transactions from "${file.name}"`);
    refreshStatusBadge();
    renderPreview(data);
  } catch (err) {
    clearInterval(tick);
    showAlert('alertBox', 'danger', '⛔ Network error: ' + err.message);
  }
}

/* ── Manual entry ────────────────────────────────────────── */
async function submitManual() {
  const text = document.getElementById('manualText').value.trim();
  if (!text) {
    showAlert('alertBox', 'warning', '⚠️ Please enter some transactions first.');
    return;
  }
  try {
    const data = await apiFetch('/api/manual', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    showAlert('alertBox', 'success', `✅ Processed ${data.total} transactions.`);
    refreshStatusBadge();
    renderPreview(data);
  } catch (err) {
    showAlert('alertBox', 'danger', '⛔ ' + err.message);
  }
}

/* ── Load sample ─────────────────────────────────────────── */
async function loadSample() {
  try {
    const data = await apiFetch('/api/sample', { method: 'POST' });
    document.getElementById('manualText').value =
      data.preview.map(t => t.join(', ')).join('\n') + '\n…';
    showAlert('alertBox', 'success', `✅ Sample dataset loaded: ${data.total} transactions.`);
    refreshStatusBadge();
    renderPreview(data);
  } catch (err) {
    showAlert('alertBox', 'danger', '⛔ ' + err.message);
  }
}

/* ── Clear ───────────────────────────────────────────────── */
function clearAll() {
  document.getElementById('manualText').value = '';
  document.getElementById('csvFileInput').value = '';
  document.getElementById('previewSection').style.display = 'none';
  document.getElementById('alertBox').innerHTML = '';
  document.getElementById('uploadProgress').style.display = 'none';
}

/* ── Render preview table + KPI ──────────────────────────── */
function renderPreview(data) {
  const section = document.getElementById('previewSection');
  const s = data.stats;

  document.getElementById('previewKpi').innerHTML = `
    <div class="kpi-card blue">
      <div class="kpi-icon">🧾</div>
      <div class="kpi-label">Total Transactions</div>
      <div class="kpi-value">${s.total_transactions}</div>
    </div>
    <div class="kpi-card green">
      <div class="kpi-icon">🏷️</div>
      <div class="kpi-label">Unique Items</div>
      <div class="kpi-value">${s.unique_items}</div>
    </div>
    <div class="kpi-card purple">
      <div class="kpi-icon">🛒</div>
      <div class="kpi-label">Avg Basket Size</div>
      <div class="kpi-value">${s.avg_basket_size}</div>
    </div>
    <div class="kpi-card orange">
      <div class="kpi-icon">⭐</div>
      <div class="kpi-label">Top Item</div>
      <div class="kpi-value kpi-sm">${s.most_frequent_item}</div>
      <div class="kpi-meta">${s.top_item_count} occurrences</div>
    </div>
  `;

  let html = `<table><thead><tr>
    <th>#</th><th>Items in Transaction</th><th>Size</th>
  </tr></thead><tbody>`;
  data.preview.forEach((txn, i) => {
    html += `<tr>
      <td class="td-mono">${i + 1}</td>
      <td>${txn.map(item => `<span class="item-pill">${item}</span>`).join('')}</td>
      <td><span class="metric-badge metric-size">${txn.length}</span></td>
    </tr>`;
  });
  if (data.total > 10) {
    html += `<tr><td colspan="3" style="text-align:center;color:var(--text3);font-size:12px;padding:12px">
      … and ${data.total - 10} more rows
    </td></tr>`;
  }
  html += '</tbody></table>';
  document.getElementById('previewTable').innerHTML = html;
  section.style.display = '';
}
