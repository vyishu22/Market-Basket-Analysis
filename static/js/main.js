/* ═══════════════════════════════════════════════════════════
   main.js — Shared utilities for SmartCart Lite
═══════════════════════════════════════════════════════════ */
'use strict';

/* ── Theme ───────────────────────────────────────────────── */
function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem('sc-theme', next);
}

// Restore saved theme on page load
(function () {
  const saved = localStorage.getItem('sc-theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
})();

/* ── Sidebar (mobile) ────────────────────────────────────── */
function toggleSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  const isOpen   = sidebar.classList.contains('open');
  sidebar.classList.toggle('open', !isOpen);
  overlay.classList.toggle('visible', !isOpen);
}

/* ── Live status badge ───────────────────────────────────── */
async function refreshStatusBadge() {
  try {
    const res  = await fetch('/api/status');
    const data = await res.json();
    const badge = document.getElementById('dataStatusBadge');
    const rulesBadge = document.getElementById('rulesBadge');
    if (!badge) return;
    if (data.loaded) {
      badge.className = 'badge badge-online';
      badge.innerHTML = `<span class="status-dot"></span>&nbsp;${data.transactions} Transactions`;
    } else {
      badge.className = 'badge badge-offline';
      badge.textContent = '● No Data';
    }
    if (rulesBadge) rulesBadge.style.display = data.rules_ready ? '' : 'none';
  } catch (_) {}
}
refreshStatusBadge();

/* ── Alert helper ────────────────────────────────────────── */
function showAlert(containerId, type, message, timeout = 5000) {
  const box = document.getElementById(containerId);
  if (!box) return;
  box.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  if (timeout) setTimeout(() => { box.innerHTML = ''; }, timeout);
}

/* ── Fetch wrapper ───────────────────────────────────────── */
async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'API error');
  return data;
}

/* ── Chart colour palette ────────────────────────────────── */
const PALETTE = [
  '#3b82f6','#06b6d4','#8b5cf6','#10b981',
  '#f59e0b','#ef4444','#ec4899','#14b8a6',
  '#84cc16','#f97316','#6366f1','#a855f7',
];

function paletteAlpha(hex, a = 0.75) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/* ── Base chart options factory ──────────────────────────── */
function baseChartOpts(xLabel = '', yLabel = '') {
  const tc = getComputedStyle(document.documentElement).getPropertyValue('--text2').trim() || '#94a3b8';
  const gc = getComputedStyle(document.documentElement).getPropertyValue('--border').trim()  || '#243050';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(17,24,39,.92)',
        padding: 10, cornerRadius: 8,
        titleColor: '#e2e8f0', bodyColor: '#94a3b8',
      },
    },
    scales: {
      x: {
        ticks: { color: tc, font: { size: 10 }, maxRotation: 45 },
        grid:  { color: gc },
        title: { display: !!xLabel, text: xLabel, color: tc },
      },
      y: {
        ticks: { color: tc, font: { size: 10 } },
        grid:  { color: gc },
        title: { display: !!yLabel, text: yLabel, color: tc },
      },
    },
  };
}

/* ── Chart registry (destroy before re-create) ───────────── */
const _charts = {};
function destroyChart(id) {
  if (_charts[id]) { _charts[id].destroy(); delete _charts[id]; }
}
function registerChart(id, instance) {
  _charts[id] = instance;
}
