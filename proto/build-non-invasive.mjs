#!/usr/bin/env node
'use strict';

/**
 * Generator untuk proto/non-invasive-proto.html (Zero-Disruption).
 * Membaca index.html secara read-only, mengisolasi localStorage & sw/manifest,
 * lalu menyuntikkan bilah preview + 2 titik masuk minimal (Kelola Debit & Bills Opt-in)
 * serta ruang Debit (Obolo deck, 3D Flip, Transfer) dan Bills (Stack/Kalender, Tandai Lunas).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC_HTML = path.join(ROOT, 'index.html');
const OUT_HTML = path.join(__dirname, 'non-invasive-proto.html');

if (!fs.existsSync(SRC_HTML)) {
  console.error('index.html tidak ditemukan. Jalankan "node build.js" terlebih dahulu.');
  process.exit(1);
}

let html = fs.readFileSync(SRC_HTML, 'utf8');

// 1. Hapus manifest & pendaftaran serviceWorker agar 0 error 404/SW saat dibuka di /proto/
html = html.replace(/<link rel="manifest" href="\.\/manifest\.webmanifest">\r?\n?/, '');
html = html.replace(
  /var inCap = !!\(window\.Capacitor[\s\S]*?navigator\.serviceWorker\.register[\s\S]*?\}\r?\n/m,
  '// [proto-ni] serviceWorker dinonaktifkan untuk mode prototipe lokal\n'
);

// Perbaiki jalur ikon relatif agar mengarah ke root repo dari /proto/
html = html.replace(/href="\.\/(favicon[^"]*|icon-[^"]*|apple-touch-icon\.png[^"]*)"/g, 'href="../$1"');

// Pastikan query ?mode=apk ikut dikenali oleh skrip inline <head> dan detectShellMode()
html = html.replace(
  "mv === 'app' || mv === 'mobile' || mv === 'mobile-app'",
  "mv === 'app' || mv === 'apk' || mv === 'mobile' || mv === 'mobile-app'"
);

// Pastikan prototipe memakai mode lokal terisolasi (mengisi data demo seed() 2027 & 12 item nyata)
// tanpa tergantung login Supabase atau menyentuh server cloud produksi.
html = html.replace(
  'function rkCloudActive() {',
  'function rkCloudActive() {\n  return false;'
);
html = html.replace(
  /if \(!SB_URL \|\| !SB_KEY\) \{\s*acctUI\(null\);/,
  'if (true) {\n    acctUI(null);'
);

// 2. Suntikkan shim isolasi localStorage di bagian paling atas <head>
const STORAGE_SHIM = `<script>
(function () {
  var PFX = 'rk-proto-ni:';
  window.__RK_PROTO_NI_PREFIX__ = PFX;
  try {
    var origGet = Storage.prototype.getItem;
    var origSet = Storage.prototype.setItem;
    var origRem = Storage.prototype.removeItem;
    Storage.prototype.getItem = function (k) {
      if (this === window.localStorage && typeof k === 'string' && k.indexOf(PFX) !== 0) {
        return origGet.call(this, PFX + k);
      }
      return origGet.call(this, k);
    };
    Storage.prototype.setItem = function (k, v) {
      if (this === window.localStorage && typeof k === 'string' && k.indexOf(PFX) !== 0) {
        return origSet.call(this, PFX + k, v);
      }
      return origSet.call(this, k, v);
    };
    Storage.prototype.removeItem = function (k) {
      if (this === window.localStorage && typeof k === 'string' && k.indexOf(PFX) !== 0) {
        return origRem.call(this, PFX + k);
      }
      return origRem.call(this, k);
    };
    // Default tema awal eksplisit 'light' (kecuali ?theme=dark atau sudah disimpan) agar sinkron dengan bilah proto
    var q = location.search || '';
    var tm = q.match(/[?&]theme=(light|dark)/i);
    if (tm && tm[1]) {
      origSet.call(window.localStorage, PFX + 'rk-theme', tm[1].toLowerCase());
    } else if (!origGet.call(window.localStorage, PFX + 'rk-theme')) {
      origSet.call(window.localStorage, PFX + 'rk-theme', 'light');
    }
  } catch (_) {}
  window.__RK_NI_RESET__ = function () {
    try {
      var ks = [];
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(PFX) === 0) ks.push(k);
      }
      ks.forEach(function (k) { window.localStorage.removeItem(k); });
    } catch (_) {}
    location.reload();
  };
})();
</script>`;

html = html.replace('<meta charset="utf-8">', () => '<meta charset="utf-8">\n' + STORAGE_SHIM);

// 3. CSS Khusus Proto Zero-Disruption (seluruh kelas memakai prefiks .ni- / #rk-ni-)
const PROTO_CSS = `
<style id="rk-ni-styles">
  :root { --ni-bar-h: 42px; }
  .ni-hidden { display: none !important; }
  body.ni-priv-on .ni-sensitive { filter: blur(6px); user-select: none; }

  /* Bilah Proto Minimal di Paling Atas */
  #rk-ni-bar {
    position: sticky;
    top: 0;
    z-index: 12000;
    width: 100%;
    align-self: stretch;
    min-height: var(--ni-bar-h);
    background: var(--bg-hud);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--border-subtle);
    padding: 6px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    font-family: var(--font-sans);
    font-size: 12px;
    color: var(--text-primary);
  }
  .ni-bar-left, .ni-bar-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .ni-bar-badge {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.04em;
    padding: 3px 9px;
    border-radius: 9999px;
    background: var(--accent-soft);
    color: var(--accent-ink);
    border: 1px solid var(--accent-border);
    white-space: nowrap;
  }
  .ni-bar-seg {
    display: inline-flex;
    background: var(--bg-subtle);
    border: 1px solid var(--border-subtle);
    border-radius: 9999px;
    padding: 2px;
    gap: 2px;
  }
  .ni-bar-btn,
  #browser-shell .ni-bar-btn,
  #mobile-app-shell .ni-bar-btn {
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 9999px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 140ms ease, color 140ms ease;
  }
  .ni-bar-btn.is-active,
  #browser-shell .ni-bar-btn.is-active,
  #mobile-app-shell .ni-bar-btn.is-active {
    background: var(--accent) !important;
    color: #FFFFFF !important;
  }
  .ni-bar-action {
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 9999px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--text-primary);
    cursor: pointer;
    white-space: nowrap;
  }
  .ni-bar-action.is-danger {
    color: var(--crimson);
    border-color: var(--crimson-border);
    background: var(--crimson-soft);
  }

  /* Kompensasi topbar & sidebar Desktop + hilangkan preview-bar APK ganda */
  body[data-shell="browser"] #browser-shell .sidebar { top: var(--ni-bar-h); }
  body[data-shell="browser"] #browser-shell .topbar { top: var(--ni-bar-h); }
  body[data-shell="mobile-app"] #mobile-app-shell .phone-preview-bar { display: none !important; }
  @media (max-width: 520px) {
    #rk-ni-bar { position: relative; padding: 6px 10px; gap: 6px; }
    .ni-bar-btn, .ni-bar-action { padding: 4px 9px; font-size: 11px; }
  }

  /* ============================================================
     Titik Masuk Minimal (Desktop + APK)
     ============================================================ */
  #browser-shell #tab-rincian #ni-desk-kelola-debit {
    margin-left: auto;
    align-self: flex-end;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 6px 14px;
    border-radius: 9999px;
    font-size: 12.5px;
    font-weight: 700;
    background: var(--accent-soft);
    color: var(--accent-ink);
    border: 1px solid var(--accent-border);
    white-space: nowrap;
    cursor: pointer;
    transition: transform 120ms ease, background-color 140ms ease;
  }
  #browser-shell #tab-rincian #ni-desk-kelola-debit:active { transform: scale(0.97); }
  #browser-shell #tab-rincian #ni-desk-kelola-debit svg { flex-shrink: 0; }

  #ni-apk-kelola-debit {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 28px;
    padding: 5px 10px;
    border-radius: 9999px;
    font-size: 11px !important;
    font-weight: 700 !important;
    line-height: 1;
    background: var(--accent-soft) !important;
    color: var(--accent-ink) !important;
    border: 1px solid var(--accent-border) !important;
    white-space: nowrap;
    cursor: pointer;
  }

  #ni-desk-bills-toggle.is-on,
  #ni-apk-bills-toggle.is-on {
    background: var(--accent);
    color: #FFFFFF;
    border-color: var(--accent);
  }
  #ni-apk-bills-toggle-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
    padding: 8px 10px;
    border-radius: var(--radius-md);
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
  }
  #ni-apk-bills-toggle-bar .ni-toggle-meta {
    font-size: 11.5px;
    font-weight: 700;
    color: var(--text-secondary);
  }
  #ni-apk-bills-toggle {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 11px;
    border-radius: 9999px;
    font-size: 11.5px !important;
    font-weight: 700 !important;
    background: var(--accent-soft) !important;
    color: var(--accent-ink) !important;
    border: 1px solid var(--accent-border) !important;
    white-space: nowrap;
  }
  #ni-apk-bills-toggle.is-on {
    background: var(--accent) !important;
    color: #FFFFFF !important;
    border-color: var(--accent) !important;
  }

  /* ============================================================
     Drawer / Ruang Debit (Obolo Deck + 3D Flip + Transfer)
     ============================================================ */
  #ni-debit-backdrop {
    position: fixed;
    inset: 0;
    z-index: 13000;
    background: rgba(15, 23, 42, 0.56);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: flex-end;
    align-items: stretch;
  }
  body[data-shell="mobile-app"] #ni-debit-backdrop {
    justify-content: center;
    align-items: flex-end;
  }
  .ni-debit-drawer {
    width: min(560px, 100vw);
    height: 100%;
    background: var(--bg-canvas);
    color: var(--text-primary);
    border-left: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-family: var(--font-sans);
  }
  body[data-shell="mobile-app"] .ni-debit-drawer {
    width: min(410px, 100vw);
    height: min(92vh, 790px);
    border-left: none;
    border-top: 1px solid var(--border-subtle);
    border-radius: 22px 22px 0 0;
  }
  .ni-drawer-head {
    padding: 14px 18px;
    background: var(--bg-surface);
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-shrink: 0;
  }
  .ni-drawer-title {
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }
  .ni-drawer-sub {
    font-size: 12px;
    color: var(--text-muted);
    margin-top: 2px;
  }
  .ni-drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ni-icon-btn,
  #browser-shell .ni-icon-btn,
  #mobile-app-shell .ni-icon-btn {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid var(--border-strong) !important;
    background: var(--bg-surface) !important;
    color: var(--text-primary);
    display: inline-grid;
    place-items: center;
    cursor: pointer;
    flex-shrink: 0;
  }
  .ni-panel {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    box-shadow: var(--shadow-xs);
  }

  /* Summary Drawer Toggle */
  .ni-sum-bar {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background: var(--bg-surface);
    color: var(--text-primary);
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }
  .ni-sum-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 10px;
  }
  .ni-sum-tile {
    padding: 10px;
    border-radius: var(--radius-sm);
    background: var(--bg-muted-row);
    border: 1px solid var(--border-subtle);
  }
  .ni-sum-tile small {
    display: block;
    font-size: 11px;
    color: var(--text-muted);
    margin-bottom: 4px;
  }
  .ni-sum-tile strong {
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  /* Obolo 3-Layer Card Fan */
  .ni-obolo-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
  }
  .ni-obolo-arrows { display: inline-flex; align-items: center; gap: 6px; }
  .ni-obolo-arrow {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--text-primary);
    font-size: 16px;
    font-weight: 700;
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .ni-obolo-fan {
    position: relative;
    padding-top: 32px;
    width: min(360px, 100%);
    margin: 0 auto 12px;
  }
  .ni-obolo-deck {
    position: relative;
    width: 100%;
    aspect-ratio: 1.586 / 1;
  }
  .ni-obolo-card {
    position: absolute;
    inset: 0;
    border-radius: 16px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid rgba(255, 255, 255, 0.24);
    box-shadow: var(--shadow-md);
    transform-origin: center top;
    transition: transform 280ms var(--ease-out), opacity 220ms var(--ease-out);
    text-align: left;
    overflow: hidden;
  }
  .ni-obolo-card.is-slot-0 { z-index: 10; opacity: 1; transform: translate3d(0, 0, 0) scale(1); cursor: pointer; }
  .ni-obolo-card.is-slot-1 { z-index: 9; opacity: 0.88; transform: translate3d(0, -15px, 0) scale(0.94); pointer-events: none; }
  .ni-obolo-card.is-slot-2 { z-index: 8; opacity: 0.76; transform: translate3d(0, -30px, 0) scale(0.88); pointer-events: none; }
  .ni-obolo-card.is-slot-hidden { z-index: 7; opacity: 0; transform: translate3d(0, -34px, 0) scale(0.84); pointer-events: none; }
  .ni-obolo-id-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
  }
  .ni-obolo-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .ni-obolo-dots { display: inline-flex; align-items: center; gap: 5px; }
  .ni-obolo-dot {
    width: 7px;
    height: 7px;
    padding: 0;
    border: 0;
    border-radius: 9999px;
    background: var(--border-strong);
    cursor: pointer;
    transition: width 200ms var(--ease-out), background-color 200ms var(--ease-out);
  }
  .ni-obolo-dot.is-on { width: 20px; background: var(--accent); }
  .ni-obolo-ring-box {
    background: var(--bg-muted-row);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
  }
  .ni-obolo-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  /* 3D Flip Card Detail */
  .ni-flip-scene {
    width: min(360px, 100%);
    margin: 0 auto 12px;
    perspective: 1100px;
  }
  .ni-flip-inner {
    position: relative;
    width: 100%;
    aspect-ratio: 1.586 / 1;
    transform-style: preserve-3d;
    transition: transform 420ms var(--ease-out);
  }
  .ni-flip-inner.is-flipped { transform: rotateY(180deg); }
  .ni-flip-face {
    position: absolute;
    inset: 0;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    border-radius: 16px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid rgba(255, 255, 255, 0.24);
    box-shadow: var(--shadow-md);
    overflow: hidden;
    cursor: pointer;
  }
  .ni-flip-back { transform: rotateY(180deg); }
  .ni-card-magstripe {
    height: 30px;
    margin: -4px -18px 8px;
    background: rgba(15, 23, 42, 0.42);
  }

  /* Opt-In Bills Module (Desktop + APK Jadwal Tagihan) */
  #ni-desk-bills-root { margin-top: 14px; }
  .ni-bills-wrap {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ni-bills-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 14px;
    border-radius: var(--radius-md);
    background: var(--bg-muted-row);
    border: 1px solid var(--border-subtle);
  }
  .ni-month-nav {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .ni-month-nav strong { min-width: 82px; text-align: center; font-size: 13px; }
  .ni-bills-summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 14px 18px;
    border-radius: var(--radius-md);
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
  }
  .ni-bills-summary .ni-sisa-val {
    font-size: clamp(1.35rem, 2.2vw, 1.75rem);
    font-weight: 800;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .ni-pct-pill {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 9999px;
    font-size: 11.5px;
    font-weight: 700;
    background: var(--emerald-soft);
    color: var(--emerald);
    border: 1px solid var(--emerald-border);
  }
  .ni-bills-stack { display: flex; flex-direction: column; gap: 10px; }
  .ni-bill-card {
    border-radius: 14px;
    border: 1px solid var(--border-subtle);
    background: var(--bg-surface);
    overflow: hidden;
    transition: border-color 150ms ease, box-shadow 150ms ease;
  }
  .ni-bill-card.is-paid { opacity: 0.88; }
  .ni-bill-head {
    width: 100%;
    text-align: left;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    background: transparent;
    color: inherit;
    border: none;
    cursor: pointer;
    font-family: inherit;
  }
  .ni-bill-icon {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    color: #FFFFFF;
    flex-shrink: 0;
  }
  .ni-bill-body {
    padding: 0 14px 13px;
    border-top: 1px dashed var(--border-subtle);
    display: none;
  }
  .ni-bill-card.is-open .ni-bill-body { display: block; padding-top: 11px; }
  .ni-bill-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; }

  /* Kalender Bills */
  .ni-cal-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(260px, 1fr);
    gap: 14px;
    align-items: start;
  }
  body[data-shell="mobile-app"] .ni-cal-layout { grid-template-columns: 1fr; }
  @media (max-width: 820px) {
    .ni-cal-layout { grid-template-columns: 1fr; }
  }
  .ni-cal-weekdays, .ni-cal-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 5px;
  }
  .ni-cal-weekdays span {
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--text-muted);
    padding-bottom: 4px;
  }
  .ni-cal-cell,
  #browser-shell .ni-cal-cell,
  #mobile-app-shell .ni-cal-cell {
    min-height: 58px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle) !important;
    background: var(--bg-surface) !important;
    color: var(--text-primary);
    padding: 5px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    cursor: pointer;
    font-family: inherit;
  }
  .ni-cal-cell.is-empty,
  #browser-shell .ni-cal-cell.is-empty,
  #mobile-app-shell .ni-cal-cell.is-empty { visibility: hidden; pointer-events: none; }
  .ni-cal-cell.is-selected,
  #browser-shell .ni-cal-cell.is-selected,
  #mobile-app-shell .ni-cal-cell.is-selected {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 2px var(--accent-soft);
  }
  .ni-cal-day { font-size: 11.5px; font-weight: 700; }
  .ni-cal-badges { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
  .ni-cal-dot {
    width: 18px;
    height: 18px;
    border-radius: 6px;
    color: #FFFFFF;
    display: grid;
    place-items: center;
    font-size: 9px;
    font-weight: 800;
  }

  /* Sub-modal Dialog (Transfer / Tandai Lunas / Gaya Kartu / Tambah Tx) */
  #ni-submodal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 14000;
    background: rgba(15, 23, 42, 0.58);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }
  body[data-shell="mobile-app"] #ni-submodal-backdrop {
    align-items: flex-end;
    padding: 0;
  }
  .ni-submodal {
    width: min(440px, 100%);
    max-height: 88vh;
    overflow-y: auto;
    background: var(--bg-surface);
    color: var(--text-primary);
    border: 1px solid var(--border-subtle);
    border-radius: 18px;
    padding: 18px;
    box-shadow: var(--shadow-lg);
    font-family: var(--font-sans);
  }
  body[data-shell="mobile-app"] .ni-submodal {
    width: min(410px, 100%);
    border-radius: 20px 20px 0 0;
  }
  .ni-form-stack { display: flex; flex-direction: column; gap: 11px; margin-top: 12px; }
  .ni-field label {
    display: block;
    font-size: 11.5px;
    font-weight: 700;
    color: var(--text-secondary);
    margin-bottom: 5px;
  }
  .ni-input, .ni-select {
    width: 100%;
    min-height: 40px;
    padding: 8px 11px;
    border-radius: 10px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--text-primary);
    font-family: inherit;
    font-size: 14px;
    box-sizing: border-box;
  }
  body[data-shell="mobile-app"] .ni-input,
  body[data-shell="mobile-app"] .ni-select { font-size: 16px; min-height: 44px; }
  .ni-err { font-size: 12px; font-weight: 700; color: var(--crimson); min-height: 16px; }
  .ni-btn,
  #browser-shell .ni-btn,
  #mobile-app-shell .ni-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 38px;
    padding: 8px 13px;
    border-radius: 10px;
    border: 1px solid var(--border-strong) !important;
    background: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 700;
    white-space: nowrap;
    flex-shrink: 0;
    cursor: pointer;
  }
  .ni-btn-primary,
  #browser-shell .ni-btn-primary,
  #mobile-app-shell .ni-btn-primary {
    background: var(--accent) !important;
    color: #FFFFFF !important;
    border-color: var(--accent) !important;
  }
  .ni-btn-soft,
  #browser-shell .ni-btn-soft,
  #mobile-app-shell .ni-btn-soft {
    background: var(--accent-soft) !important;
    color: var(--accent-ink) !important;
    border-color: var(--accent-border) !important;
  }
  .ni-preset-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }
  .ni-preset-chip {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--text-primary);
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    text-align: left;
  }
  .ni-preset-chip.is-on { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
  .ni-swatch { width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0; }

  #ni-toast {
    position: fixed;
    left: 50%;
    bottom: 22px;
    transform: translateX(-50%);
    z-index: 15000;
    width: max-content;
    max-width: calc(100vw - 24px);
    background: #0F172A;
    color: #FFFFFF;
    padding: 10px 14px;
    border-radius: 12px;
    box-shadow: var(--shadow-lg);
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12.5px;
    font-weight: 600;
  }
  body[data-shell="mobile-app"] #ni-toast { bottom: 84px; }
  #ni-toast button {
    background: rgba(255, 255, 255, 0.16);
    color: #FFFFFF;
    border: none;
    border-radius: 8px;
    padding: 4px 9px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    flex-shrink: 0;
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    .ni-obolo-card, .ni-obolo-dot, .ni-flip-inner { transition: none !important; }
  }
</style>`;

// 4. HTML Shell (Bilah Proto + Kontainer Drawer & Sub-modal & Toast)
const PROTO_DOM = `
<div id="rk-ni-bar" role="region" aria-label="Bilah Kontrol Prototipe">
  <div class="ni-bar-left">
    <span class="ni-bar-badge">PROTO · ZERO-DISRUPTION</span>
    <div class="ni-bar-seg" role="group" aria-label="Pilih Mode Tampilan">
      <button type="button" class="ni-bar-btn" id="ni-sw-desktop" data-ni-preview="desktop">Mode Web Desktop</button>
      <button type="button" class="ni-bar-btn" id="ni-sw-apk" data-ni-preview="apk">Mode APK (390px)</button>
    </div>
  </div>
  <div class="ni-bar-right">
    <button type="button" class="ni-bar-action" id="ni-sw-theme">Tema: Terang</button>
    <button type="button" class="ni-bar-action is-danger" id="ni-btn-reset">Reset Data Demo</button>
  </div>
</div>
<div id="ni-debit-backdrop" class="ni-hidden" role="dialog" aria-modal="true" aria-label="Ruang Kartu Debit"></div>
<div id="ni-submodal-backdrop" class="ni-hidden" role="dialog" aria-modal="true" aria-label="Dialog Modul"></div>
<div id="ni-toast" class="ni-hidden" role="status" aria-live="polite"></div>
`;

// 5. Skrip Modul Zero-Disruption (mengait ke state nyata S / ALL / kasLinked() / occ())
const PROTO_SCRIPT = String.raw`
<script id="rk-ni-runtime">
(function () {
  var WALLET_KEY = 'rk-ni-wallet-v1';

  var CARD_PRESETS = {
    jago: { label: 'Jago', bank: 'Bank Jago', grad: 'linear-gradient(135deg, #FDE047 0%, #F59E0B 100%)', ink: '#18181B', chip: '#D97706', swatch: '#F59E0B', network: 'VISA' },
    mandiri: { label: 'Mandiri', bank: 'Mandiri', grad: 'linear-gradient(135deg, #0F294A 0%, #1E3A8A 70%, #1D4ED8 100%)', ink: '#FFFFFF', chip: '#FBBF24', swatch: '#1E3A8A', network: 'VISA' },
    bca: { label: 'BCA', bank: 'BCA', grad: 'linear-gradient(135deg, #0B4197 0%, #0F52BA 60%, #2563EB 100%)', ink: '#FFFFFF', chip: '#FBBF24', swatch: '#0F52BA', network: 'MASTERCARD' },
    'bca-prioritas': { label: 'BCA Prioritas', bank: 'BCA Prioritas', grad: 'linear-gradient(135deg, #0F172A 0%, #1E293B 58%, #334155 100%)', ink: '#F8FAFC', chip: '#E2E8F0', swatch: '#1E293B', network: 'MASTERCARD' },
    bri: { label: 'BRI', bank: 'BRI', grad: 'linear-gradient(135deg, #003D7A 0%, #00529C 65%, #0284C7 100%)', ink: '#FFFFFF', chip: '#FBBF24', swatch: '#00529C', network: 'GPN' },
    bni: { label: 'BNI', bank: 'BNI', grad: 'linear-gradient(135deg, #0F5156 0%, #115E59 55%, #EA580C 100%)', ink: '#FFFFFF', chip: '#FDE047', swatch: '#0F5156', network: 'MASTERCARD' },
    seabank: { label: 'SeaBank', bank: 'SeaBank', grad: 'linear-gradient(135deg, #FFEDD5 0%, #FB923C 45%, #EA580C 100%)', ink: '#18181B', chip: '#9A3412', swatch: '#EA580C', network: 'GPN' },
    blu: { label: 'Blu', bank: 'blu by BCA', grad: 'linear-gradient(135deg, #083344 0%, #0E7490 65%, #0284C7 100%)', ink: '#FFFFFF', chip: '#A5F3FC', swatch: '#0E7490', network: 'MASTERCARD' },
    jenius: { label: 'Jenius', bank: 'Jenius BTPN', grad: 'linear-gradient(135deg, #3B0764 0%, #6D28D9 65%, #2563EB 100%)', ink: '#FFFFFF', chip: '#FDE68A', swatch: '#6D28D9', network: 'VISA' },
    custom: { label: 'Kustom', bank: 'Kartu Kustom', grad: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', ink: '#FFFFFF', chip: '#FBBF24', swatch: '#334155', network: 'VISA' }
  };

  var CUSTOM_SWATCHES = [
    { name: 'Biru Samudra', grad: 'linear-gradient(135deg, #0F294A 0%, #1D4ED8 100%)', ink: '#FFFFFF', hex: '#1D4ED8' },
    { name: 'Zamrud', grad: 'linear-gradient(135deg, #064E3B 0%, #047857 100%)', ink: '#FFFFFF', hex: '#047857' },
    { name: 'Obsidian', grad: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)', ink: '#FFFFFF', hex: '#1E293B' },
    { name: 'Indigo', grad: 'linear-gradient(135deg, #312E81 0%, #6D28D9 100%)', ink: '#FFFFFF', hex: '#6D28D9' },
    { name: 'Marun', grad: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 100%)', ink: '#FFFFFF', hex: '#B91C1C' },
    { name: 'Amber', grad: 'linear-gradient(135deg, #FDE047 0%, #F59E0B 100%)', ink: '#18181B', hex: '#F59E0B' }
  ];

  var BRAND_MATCHERS = [
    { re: /netflix/i, color: '#B91C1C', svg: '<path d="M7 4h3.5l3.5 9.5V4H17v16h-3.4L10 10.3V20H7V4z" fill="currentColor"/>' },
    { re: /spotify/i, color: '#047857', svg: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><path d="M8 10c2.6-.7 5.5-.5 8 .6M8.6 13c2.1-.5 4.4-.3 6.4.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/>' },
    { re: /vidio|iptv|torbox|youtube/i, color: '#BE123C', svg: '<rect x="3" y="6" width="18" height="12" rx="3.5" stroke="currentColor" stroke-width="2" fill="none"/><polygon points="10.5 9.2 15.5 12 10.5 14.8" fill="currentColor"/>' },
    { re: /warp|kuota|wifi|internet|biznet/i, color: '#1D4ED8', svg: '<path d="M3.5 9.5a12.5 12.5 0 0 1 17 0M6.8 13.2a8 8 0 0 1 10.4 0M10.2 16.8a3.2 3.2 0 0 1 3.6 0" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" fill="none"/><circle cx="12" cy="19.5" r="1.3" fill="currentColor"/>' },
    { re: /bpjs/i, color: '#0F766E', svg: '<path d="M12 3l7.5 3v6c0 5-3.2 8.2-7.5 9.5C7.7 20.2 4.5 17 4.5 12V6L12 3z" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' },
    { re: /pln|listrik/i, color: '#B45309', svg: '<polygon points="13 2.5 4.5 13.5 11.5 13.5 10.5 21.5 19.5 10.5 12.5 10.5" fill="currentColor"/>' },
    { re: /saham|btc|invest/i, color: '#047857', svg: '<polyline points="4 17 10 11 14 14 20 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polyline points="15 7 20 7 20 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' },
    { re: /vitamin|magnesium|blackmores|facial/i, color: '#6D28D9', svg: '<path d="M12 20.5s-7-4.5-7-10.2a4.2 4.2 0 0 1 7-3.1 4.2 4.2 0 0 1 7 3.1c0 5.7-7 10.2-7 10.2z" stroke="currentColor" stroke-width="2" fill="none"/>' }
  ];

  var CAT_FALLBACK = {
    Investasi: { color: '#0F766E', svg: '<polyline points="4 17 10 11 14 14 20 7" stroke="currentColor" stroke-width="2.2" fill="none"/>' },
    Kesehatan: { color: '#047857', svg: '<path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2" fill="none"/>' },
    Hiburan: { color: '#7E22CE', svg: '<polygon points="8 6 18 12 8 18" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/>' },
    Utilitas: { color: '#B45309', svg: '<circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="2" fill="none"/>' }
  };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function niYmFromState() {
    var y = (typeof S !== 'undefined' && S && S.year) ? +S.year : 2027;
    var m = (typeof smEff === 'function') ? smEff() : 0;
    return y + '-' + pad2(m + 1);
  }
  function niDefaultWallet() {
    var ym = niYmFromState();
    return {
      privacy: false,
      summaryOpen: false,
      deckIdx: 0,
      flippedCardId: null,
      detailOpen: false,
      debitMonth: ym,
      txSearch: '',
      billsOptIn: false,
      billsView: 'stack',
      billsSort: 'due',
      billsMonth: ym,
      expandedBillKey: '',
      selectedCalIso: '',
      accounts: [
        { id: 'jago-rt', preset: 'jago', bank: 'Bank Jago', name: 'Kantong Rumah Tangga', network: 'VISA', last4: '0391', exp: '09/29', openBal: 4500000, monthlyBudget: 3500000, customColor: null },
        { id: 'mandiri-utama', preset: 'mandiri', bank: 'Mandiri', name: 'Debit Utama', network: 'VISA', last4: '4820', exp: '11/28', openBal: 12250000, monthlyBudget: 6000000, customColor: null },
        { id: 'bca-prioritas', preset: 'bca-prioritas', bank: 'BCA Prioritas', name: 'Tabungan', network: 'MASTERCARD', last4: '8104', exp: '04/30', openBal: 8500000, monthlyBudget: 4000000, customColor: null }
      ],
      debitTxs: [
        { id: 'ntx-1', acctId: 'jago-rt', d: ym + '-05', t: '-', amt: 250000, cat: 'Belanja Dapur', note: 'Belanja pekan pertama' },
        { id: 'ntx-2', acctId: 'mandiri-utama', d: ym + '-03', t: '+', amt: 500000, cat: 'Bonus', note: 'Reimburse transport' },
        { id: 'ntx-3', acctId: 'mandiri-utama', d: ym + '-04', t: '-', amt: 500000, cat: 'Keluarga', note: 'Kirim rutin' }
      ],
      cardAssignments: {}
    };
  }

  function loadNi() {
    try {
      var raw = window.localStorage.getItem(WALLET_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && Array.isArray(p.accounts) && p.accounts.length) {
          return Object.assign(niDefaultWallet(), p);
        }
      }
    } catch (_) {}
    return niDefaultWallet();
  }

  var NI = loadNi();
  var debitDrawerOpen = false;
  var toastTimer = null;

  function saveNi() {
    try { window.localStorage.setItem(WALLET_KEY, JSON.stringify(NI)); } catch (_) {}
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtRp(n) {
    if (typeof rp === 'function') return rp(n);
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '-Rp\u00A0' : 'Rp\u00A0') + Math.abs(v).toLocaleString('id-ID');
  }
  function parseRp(val) {
    var d = String(val || '').replace(/[^\d]/g, '');
    return d ? parseInt(d, 10) : 0;
  }
  function cardStyle(acct) {
    var base = CARD_PRESETS[acct.preset] || CARD_PRESETS.bca;
    if (acct.preset === 'custom' && acct.customColor) {
      var sw = CUSTOM_SWATCHES.find(function (c) { return c.hex === acct.customColor; });
      if (sw) return Object.assign({}, base, { bank: acct.bank || 'Kartu Kustom', grad: sw.grad, ink: sw.ink, swatch: sw.hex });
    }
    return base;
  }
  function billIcon(name, cat) {
    var hit = BRAND_MATCHERS.find(function (m) { return m.re.test(name || ''); });
    if (hit) return hit;
    return CAT_FALLBACK[cat] || { color: '#0F52BA', svg: '<rect x="5" y="4" width="14" height="16" rx="2" stroke="currentColor" stroke-width="2" fill="none"/><path d="M8.5 9h7M8.5 13h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' };
  }
  function cardStats(acct, ym) {
    var tin = 0, tout = 0, xnet = 0;
    NI.debitTxs.forEach(function (tx) {
      if (tx.acctId !== acct.id) return;
      if (tx.d.slice(0, 7) === ym) {
        if (tx.xferId) {
          xnet += (tx.t === '+' ? tx.amt : -tx.amt);
        } else {
          if (tx.t === '+') tin += tx.amt;
          else tout += tx.amt;
        }
      }
    });
    var bal = (acct.openBal || 0) + tin - tout + xnet;
    return { open: acct.openBal || 0, tin: tin, tout: tout, xnet: xnet, bal: bal };
  }
  function shiftYm(ym, delta) {
    var y = parseInt(ym.slice(0, 4), 10);
    var m = parseInt(ym.slice(5, 7), 10) - 1 + delta;
    while (m < 0) { m += 12; y -= 1; }
    while (m > 11) { m -= 12; y += 1; }
    return y + '-' + pad2(m + 1);
  }
  function ymLabel(ym) {
    var mNames = (typeof MON !== 'undefined' && MON.length === 12) ? MON : ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    var m = parseInt(ym.slice(5, 7), 10) - 1;
    return (mNames[m] || ym.slice(5, 7)) + ' ' + ym.slice(0, 4);
  }
  function showNiToast(msg, undoLabel, onUndo) {
    var el = document.getElementById('ni-toast');
    if (!el) return;
    if (toastTimer) clearTimeout(toastTimer);
    el.innerHTML = '<span>' + escHtml(msg) + '</span>' + (undoLabel ? '<button type="button" id="ni-toast-undo">' + escHtml(undoLabel) + '</button>' : '');
    el.classList.remove('ni-hidden');
    if (undoLabel && onUndo) {
      var uBtn = document.getElementById('ni-toast-undo');
      if (uBtn) uBtn.onclick = function () { el.classList.add('ni-hidden'); onUndo(); };
    }
    toastTimer = setTimeout(function () { el.classList.add('ni-hidden'); }, 5200);
  }

  /* ============================================================
     1. Sinkronisasi Bilah Top Proto (#rk-ni-bar)
     ============================================================ */
  function syncTopBar() {
    var mode = (typeof getShellMode === 'function') ? getShellMode() : 'browser';
    var isApk = (mode === 'mobile-app');
    var bDesk = document.getElementById('ni-sw-desktop');
    var bApk = document.getElementById('ni-sw-apk');
    var bTheme = document.getElementById('ni-sw-theme');
    if (bDesk) bDesk.classList.toggle('is-active', !isApk);
    if (bApk) bApk.classList.toggle('is-active', isApk);
    var curT = (typeof themeCur === 'function') ? themeCur() : (document.documentElement.getAttribute('data-theme') || 'light');
    if (bTheme) bTheme.textContent = curT === 'dark' ? 'Tema: Gelap' : 'Tema: Terang';
  }

  /* ============================================================
     2. Injeksi 2 Titik Masuk Minimal (Tanpa Mengubah Layout Asli)
     ============================================================ */
  function injectEntryPoints() {
    // A1. Desktop Rincian: tepat 1 tombol kompak Kelola Debit di sebelah kiri seg Minggu|Bulan|Tahun
    var heroRow = document.querySelector('#browser-shell #tab-rincian .hero-balance-row');
    if (heroRow && !document.getElementById('ni-desk-kelola-debit')) {
      var seg = heroRow.querySelector('.seg[aria-label="Rentang Grafik Kas"]');
      if (seg) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'ni-desk-kelola-debit';
        btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg><span>Kelola Debit</span>';
        btn.addEventListener('click', function () { openDebitDrawer(); });
        heroRow.insertBefore(btn, seg);
      }
    }

    // A2. APK Rincian: tepat 1 pill kompak Kelola Debit sejajar dengan SALDO REALTIME di .wallet-top
    var walletTop = document.querySelector('#mobile-app-shell .wallet-hero .wallet-top');
    if (walletTop && !document.getElementById('ni-apk-kelola-debit')) {
      var mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'ni-apk-kelola-debit';
      mBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/></svg><span>Kelola Debit</span>';
      mBtn.addEventListener('click', function () { openDebitDrawer(); });
      walletTop.appendChild(mBtn);
    }

    // B1. Desktop Transaksi: pintasan kecil Kartu Debit di header Buku Kas (0% ubah layout kas)
    var kasHistHdr = document.querySelector('#browser-shell #kas-hist .card-header');
    if (kasHistHdr && !document.getElementById('ni-desk-kas-debit')) {
      var kBtn = document.createElement('button');
      kBtn.type = 'button';
      kBtn.id = 'ni-desk-kas-debit';
      kBtn.className = 'btn btn-secondary btn-sm';
      kBtn.textContent = 'Kartu Debit';
      kBtn.addEventListener('click', function () { openDebitDrawer(); });
      var targetSlot = kasHistHdr.querySelector('.kas-hist-actions') || kasHistHdr.lastElementChild;
      if (targetSlot && targetSlot.tagName === 'DIV') targetSlot.appendChild(kBtn);
      else kasHistHdr.appendChild(kBtn);
    }

    // B2. APK Transaksi: chip kecil Kartu Debit di #m-kas-subnav (0% ubah layout daftar kas)
    var mKasSub = document.querySelector('#mobile-app-shell #m-kas-subnav');
    if (mKasSub && !document.getElementById('ni-apk-kas-debit')) {
      var mkBtn = document.createElement('button');
      mkBtn.type = 'button';
      mkBtn.id = 'ni-apk-kas-debit';
      mkBtn.className = 'p-chip';
      mkBtn.textContent = 'Kartu Debit';
      mkBtn.addEventListener('click', function () { openDebitDrawer(); });
      mKasSub.appendChild(mkBtn);
    }

    // C1. Desktop Jadwal Tagihan: tombol opt-in Tampilan Kartu & Kalender
    var jadCard = document.querySelector('#browser-shell #jadwal-card');
    if (jadCard && !document.getElementById('ni-desk-bills-toggle')) {
      var hdrActions = jadCard.querySelector('.card-header > div:nth-child(2)') || jadCard.querySelector('.card-header');
      if (hdrActions) {
        var jBtn = document.createElement('button');
        jBtn.type = 'button';
        jBtn.id = 'ni-desk-bills-toggle';
        jBtn.className = 'btn btn-secondary btn-sm';
        jBtn.textContent = 'Tampilan Kartu & Kalender';
        jBtn.addEventListener('click', function () {
          NI.billsOptIn = !NI.billsOptIn;
          saveNi();
          syncBillsOptIn();
        });
        hdrActions.insertBefore(jBtn, hdrActions.firstChild);
      }
    }

    // C2. APK Jadwal Tagihan: strip opt-in Tampilan Kartu & Kalender
    var mJadPane = document.querySelector('#mobile-app-shell #m-jad-pane-list');
    if (mJadPane && !document.getElementById('ni-apk-bills-toggle-bar')) {
      var bar = document.createElement('div');
      bar.id = 'ni-apk-bills-toggle-bar';
      bar.innerHTML = '<span class="ni-toggle-meta">Mode tampilan tagihan</span><button type="button" id="ni-apk-bills-toggle">Tampilan Kartu &amp; Kalender</button>';
      mJadPane.insertBefore(bar, mJadPane.firstChild);
      bar.querySelector('#ni-apk-bills-toggle').addEventListener('click', function () {
        NI.billsOptIn = !NI.billsOptIn;
        saveNi();
        syncBillsOptIn();
      });
    }
  }

  /* ============================================================
     3. Ruang Debit (Obolo Card Deck + 3D Flip + Transfer)
     ============================================================ */
  function renderDebitDrawer() {
    var wrap = document.getElementById('ni-debit-backdrop');
    if (!wrap) return;
    if (!debitDrawerOpen) {
      wrap.classList.add('ni-hidden');
      wrap.innerHTML = '';
      return;
    }
    wrap.classList.remove('ni-hidden');

    var ym = NI.debitMonth || niYmFromState();
    var cards = NI.accounts;
    if (NI.deckIdx >= cards.length) NI.deckIdx = 0;
    var active = cards[NI.deckIdx] || cards[0];
    var stActive = cardStyle(active);
    var statActive = cardStats(active, ym);

    // Hitung total gabungan tanpa double-count transfer
    var totalAll = 0, totalIn = 0, totalOut = 0;
    cards.forEach(function (c) {
      var s = cardStats(c, ym);
      totalAll += s.bal;
      totalIn += s.tin;
      totalOut += s.tout;
    });

    // Obolo 3-layer fan slots
    var fanHtml = cards.map(function (c, idx) {
      var rel = (idx - NI.deckIdx + cards.length) % cards.length;
      var slotCls = rel === 0 ? 'is-slot-0' : (rel === 1 ? 'is-slot-1' : (rel === 2 ? 'is-slot-2' : 'is-slot-hidden'));
      var sty = cardStyle(c);
      var cst = cardStats(c, ym);
      return '<button type="button" class="ni-obolo-card ' + slotCls + '" ' + (rel === 0 ? 'id="ni-obolo-front"' : '') + ' data-ni-card-slot="' + idx + '" style="background-color:' + sty.swatch + ';background-image:' + sty.grad + ';color:' + sty.ink + ';">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<strong style="font-size:13.5px;letter-spacing:-0.01em;">' + escHtml(sty.bank) + '</strong>' +
          '<span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:9999px;border:1px solid currentColor;opacity:0.85;">DEBIT</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<span style="width:34px;height:24px;border-radius:6px;background:' + sty.chip + ';opacity:0.92;display:inline-block;border:1px solid rgba(255,255,255,0.3);"></span>' +
          '<span class="mono" style="font-size:13px;font-weight:700;letter-spacing:0.08em;">•••• ' + escHtml(c.last4) + '</span>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:8px;">' +
          '<div><div style="font-size:11px;opacity:0.8;">' + escHtml(c.name) + '</div><div class="ni-sensitive mono" style="font-size:15px;font-weight:800;">' + escHtml(fmtRp(cst.bal)) + '</div></div>' +
          '<span class="mono" style="font-size:11px;opacity:0.85;">Exp ' + escHtml(c.exp || '09/29') + '</span>' +
        '</div>' +
      '</button>';
    }).join('');

    var dotsHtml = cards.map(function (c, i) {
      return '<button type="button" class="ni-obolo-dot' + (i === NI.deckIdx ? ' is-on' : '') + '" data-ni-dot="' + i + '" aria-label="Pilih kartu ' + escHtml(c.name) + '"></button>';
    }).join('');

    // Ring SVG 46x46 r=20.5 stroke-width=5 mulai jam 12 searah jarum jam
    var r = 20.5;
    var circ = +(2 * Math.PI * r).toFixed(2);
    var budget = Math.max(1, active.monthlyBudget || statActive.open || 1);
    var ratio = Math.min(1, statActive.tout / budget);
    var dash = +(circ * ratio).toFixed(2);

    // Transaksi kartu aktif bulan terpilih
    var q = (NI.txSearch || '').trim().toLowerCase();
    var txList = NI.debitTxs.filter(function (tx) {
      if (tx.acctId !== active.id) return false;
      if (tx.d.slice(0, 7) !== ym) return false;
      if (!q) return true;
      return (tx.note + ' ' + tx.cat).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) { return a.d < b.d ? 1 : (a.d > b.d ? -1 : 0); });

    var txRowsHtml = txList.length ? txList.map(function (tx) {
      var plus = tx.t === '+';
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--border-subtle);">' +
        '<div style="min-width:0;">' +
          '<div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(tx.note || tx.cat) + '</div>' +
          '<div style="font-size:11.5px;color:var(--text-muted);">' + escHtml(tx.d) + ' · ' + escHtml(tx.cat) + (tx.xferId ? ' · Transfer internal' : '') + '</div>' +
        '</div>' +
        '<span class="ni-sensitive mono" style="font-size:13px;font-weight:800;white-space:nowrap;color:' + (plus ? 'var(--emerald)' : 'var(--crimson)') + ';">' + (plus ? '+' : '−') + escHtml(fmtRp(tx.amt)) + '</span>' +
      '</div>';
    }).join('') : '<div style="padding:14px 0;text-align:center;font-size:12.5px;color:var(--text-muted);">Belum ada mutasi kartu di ' + escHtml(ymLabel(ym)) + '.</div>';

    var flipped = NI.flippedCardId === active.id;

    wrap.innerHTML =
      '<div class="ni-debit-drawer" id="ni-debit-drawer">' +
        '<div class="ni-drawer-head">' +
          '<div>' +
            '<h2 class="ni-drawer-title">Kartu Debit</h2>' +
            '<div class="ni-drawer-sub">Gabungan <strong class="ni-sensitive">' + escHtml(fmtRp(totalAll)) + '</strong> · ' + cards.length + ' kartu aktif</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;">' +
            '<button type="button" class="ni-icon-btn" id="ni-btn-priv" title="Sembunyikan/Tampilkan Saldo" aria-label="Toggle Privasi">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>' +
            '</button>' +
            '<button type="button" class="ni-btn ni-btn-soft" id="ni-btn-add-card">+ Kartu</button>' +
            '<button type="button" class="ni-icon-btn" id="ni-btn-close-drawer" aria-label="Tutup Drawer">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="ni-drawer-body">' +
          '<div>' +
            '<button type="button" class="ni-sum-bar" id="ni-btn-toggle-sum">' +
              '<span>' + (NI.summaryOpen ? 'Sembunyikan ringkasan gabungan' : 'Tampilkan ringkasan gabungan') + '</span>' +
              '<span>' + (NI.summaryOpen ? '▲' : '▼') + '</span>' +
            '</button>' +
            (NI.summaryOpen ? (
              '<div class="ni-sum-grid">' +
                '<div class="ni-sum-tile"><small>Total Saldo</small><strong class="ni-sensitive">' + escHtml(fmtRp(totalAll)) + '</strong></div>' +
                '<div class="ni-sum-tile"><small>Uang Masuk</small><strong class="ni-sensitive" style="color:var(--emerald)">+' + escHtml(fmtRp(totalIn)) + '</strong></div>' +
                '<div class="ni-sum-tile"><small>Keluar Bulan Ini</small><strong class="ni-sensitive" style="color:var(--crimson)">−' + escHtml(fmtRp(totalOut)) + '</strong></div>' +
              '</div>'
            ) : '') +
          '</div>' +

          '<section class="ni-panel" aria-label="Deck Kartu Debit">' +
            '<div class="ni-obolo-head">' +
              '<div><div style="font-size:15px;font-weight:800;">Koleksi Kartu</div><div style="font-size:11.5px;color:var(--text-muted);">' + cards.length + ' kartu · Ketuk kartu depan untuk geser</div></div>' +
              '<div class="ni-obolo-arrows">' +
                '<button type="button" class="ni-obolo-arrow" id="ni-deck-prev" aria-label="Kartu sebelumnya">‹</button>' +
                '<button type="button" class="ni-obolo-arrow" id="ni-deck-next" aria-label="Kartu berikutnya">›</button>' +
              '</div>' +
            '</div>' +
            '<div class="ni-obolo-fan"><div class="ni-obolo-deck">' + fanHtml + '</div></div>' +
            '<div class="ni-obolo-id-row">' +
              '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
                '<div class="ni-obolo-avatar" style="background:' + stActive.swatch + ';color:' + stActive.ink + ';">' + escHtml((active.bank || 'DK').slice(0, 2).toUpperCase()) + '</div>' +
                '<div style="min-width:0;">' +
                  '<div style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(active.name) + '</div>' +
                  '<div style="font-size:11.5px;color:var(--text-muted);">' + escHtml(stActive.bank) + ' · debit</div>' +
                '</div>' +
              '</div>' +
              '<div class="ni-obolo-dots">' + dotsHtml + '</div>' +
            '</div>' +
            '<div class="ni-obolo-ring-box">' +
              '<svg width="46" height="46" viewBox="0 0 46 46" style="transform:rotate(-90deg);flex-shrink:0;">' +
                '<circle cx="23" cy="23" r="' + r + '" stroke-width="5" stroke="var(--border-strong)" fill="none"/>' +
                '<circle cx="23" cy="23" r="' + r + '" stroke-width="5" stroke="var(--accent)" fill="none" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + circ + '"/>' +
              '</svg>' +
              '<div style="min-width:0;">' +
                '<div class="ni-sensitive mono" style="font-size:14px;font-weight:800;">' + escHtml(fmtRp(statActive.tout)) + ' terpakai</div>' +
                '<div class="ni-sensitive" style="font-size:11.5px;color:var(--text-muted);">dari batas ' + escHtml(fmtRp(budget)) + ' bulan ini</div>' +
              '</div>' +
            '</div>' +
            '<div class="ni-obolo-actions">' +
              '<button type="button" class="ni-btn" id="ni-btn-open-xfer">Transfer &gt;</button>' +
              '<button type="button" class="ni-btn ni-btn-soft" id="ni-btn-toggle-detail">' + (NI.detailOpen ? 'Tutup Detail' : 'Detail &amp; 3D Flip &gt;') + '</button>' +
            '</div>' +
          '</section>' +

          '<section class="ni-panel" id="ni-card-detail-sec">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">' +
              '<div><strong style="font-size:14.5px;">' + escHtml(active.name) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">Ketuk kartu untuk memutar 3D · Edit gaya / tambah transaksi</div></div>' +
              '<div class="ni-month-nav">' +
                '<button type="button" class="ni-icon-btn" id="ni-dmon-prev" aria-label="Bulan sebelumnya">‹</button>' +
                '<strong id="ni-dmon-lbl">' + escHtml(ymLabel(ym)) + '</strong>' +
                '<button type="button" class="ni-icon-btn" id="ni-dmon-next" aria-label="Bulan berikutnya">›</button>' +
              '</div>' +
            '</div>' +
            '<div class="ni-flip-scene">' +
              '<div class="ni-flip-inner' + (flipped ? ' is-flipped' : '') + '" id="ni-flip-card" role="button" tabindex="0" aria-label="Putar kartu 3D">' +
                '<div class="ni-flip-face" style="background-color:' + stActive.swatch + ';background-image:' + stActive.grad + ';color:' + stActive.ink + ';">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                    '<strong style="font-size:14px;">' + escHtml(stActive.bank) + '</strong>' +
                    '<span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:9999px;border:1px solid currentColor;">' + escHtml(active.network || stActive.network) + '</span>' +
                  '</div>' +
                  '<div style="display:flex;align-items:center;gap:12px;">' +
                    '<span style="width:36px;height:26px;border-radius:6px;background:' + stActive.chip + ';display:inline-block;"></span>' +
                    '<span class="mono" style="font-size:13.5px;font-weight:700;letter-spacing:0.08em;">•••• ' + escHtml(active.last4) + '</span>' +
                  '</div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:flex-end;">' +
                    '<div><div style="font-size:11px;opacity:0.8;">Saldo Kartu</div><div class="ni-sensitive mono" style="font-size:17px;font-weight:800;">' + escHtml(fmtRp(statActive.bal)) + '</div></div>' +
                    '<span style="font-size:11px;font-weight:700;opacity:0.9;">Ketuk balik ↻</span>' +
                  '</div>' +
                '</div>' +
                '<div class="ni-flip-face ni-flip-back" style="background-color:' + stActive.swatch + ';background-image:' + stActive.grad + ';color:' + stActive.ink + ';">' +
                  '<div class="ni-card-magstripe"></div>' +
                  '<div>' +
                    '<div style="font-size:11px;opacity:0.78;">Nama Kantong / Alias</div>' +
                    '<div style="font-size:14.5px;font-weight:800;">' + escHtml(active.name) + '</div>' +
                  '</div>' +
                  '<div style="display:flex;justify-content:space-between;align-items:flex-end;">' +
                    '<div><div style="font-size:11px;opacity:0.78;">Nomor Kartu Tersamar</div><div class="mono" style="font-size:13px;font-weight:700;">•••• •••• •••• ' + escHtml(active.last4) + '</div></div>' +
                    '<div style="text-align:right;"><div style="font-size:11px;opacity:0.78;">Berlaku</div><div class="mono" style="font-size:13px;font-weight:700;">' + escHtml(active.exp || '09/29') + '</div></div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ni-sum-grid" style="margin-bottom:10px;">' +
              '<div class="ni-sum-tile"><small>Awal Bulan</small><strong class="ni-sensitive">' + escHtml(fmtRp(statActive.open)) + '</strong></div>' +
              '<div class="ni-sum-tile"><small>Uang Masuk</small><strong class="ni-sensitive" style="color:var(--emerald)">+' + escHtml(fmtRp(statActive.tin)) + '</strong></div>' +
              '<div class="ni-sum-tile"><small>Terpakai</small><strong class="ni-sensitive" style="color:var(--crimson)">−' + escHtml(fmtRp(statActive.tout)) + '</strong></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
              '<button type="button" class="ni-btn ni-btn-primary" id="ni-btn-add-tx">+ Catat Transaksi</button>' +
              '<button type="button" class="ni-btn" id="ni-btn-edit-style">Ubah Gaya Bank</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
              '<strong style="font-size:13px;">Riwayat Mutasi Kartu</strong>' +
              '<input type="search" class="ni-input" id="ni-tx-search" style="max-width:170px;min-height:32px;padding:4px 9px;font-size:12px;" placeholder="Cari catatan..." value="' + escHtml(NI.txSearch) + '"/>' +
            '</div>' +
            '<div id="ni-tx-rows">' + txRowsHtml + '</div>' +
          '</section>' +
        '</div>' +
      '</div>';

    // Bind Drawer Events
    wrap.onclick = function (e) {
      if (e.target === wrap) { debitDrawerOpen = false; renderDebitDrawer(); }
    };
    document.getElementById('ni-btn-close-drawer').onclick = function () { debitDrawerOpen = false; renderDebitDrawer(); };
    document.getElementById('ni-btn-priv').onclick = function () {
      NI.privacy = !NI.privacy;
      document.body.classList.toggle('ni-priv-on', NI.privacy);
      saveNi();
    };
    document.getElementById('ni-btn-toggle-sum').onclick = function () { NI.summaryOpen = !NI.summaryOpen; saveNi(); renderDebitDrawer(); };
    document.getElementById('ni-deck-prev').onclick = function () { NI.deckIdx = (NI.deckIdx - 1 + cards.length) % cards.length; NI.flippedCardId = null; saveNi(); renderDebitDrawer(); };
    document.getElementById('ni-deck-next').onclick = function () { NI.deckIdx = (NI.deckIdx + 1) % cards.length; NI.flippedCardId = null; saveNi(); renderDebitDrawer(); };
    var frontCard = document.getElementById('ni-obolo-front');
    if (frontCard) frontCard.onclick = function () { NI.deckIdx = (NI.deckIdx + 1) % cards.length; NI.flippedCardId = null; saveNi(); renderDebitDrawer(); };
    wrap.querySelectorAll('[data-ni-dot]').forEach(function (d) {
      d.onclick = function () { NI.deckIdx = +d.getAttribute('data-ni-dot'); NI.flippedCardId = null; saveNi(); renderDebitDrawer(); };
    });
    document.getElementById('ni-btn-toggle-detail').onclick = function () {
      NI.detailOpen = !NI.detailOpen;
      var sec = document.getElementById('ni-card-detail-sec');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    var flipEl = document.getElementById('ni-flip-card');
    if (flipEl) flipEl.onclick = function () {
      NI.flippedCardId = (NI.flippedCardId === active.id) ? null : active.id;
      flipEl.classList.toggle('is-flipped', NI.flippedCardId === active.id);
    };
    document.getElementById('ni-dmon-prev').onclick = function () { NI.debitMonth = shiftYm(ym, -1); saveNi(); renderDebitDrawer(); };
    document.getElementById('ni-dmon-next').onclick = function () { NI.debitMonth = shiftYm(ym, 1); saveNi(); renderDebitDrawer(); };
    document.getElementById('ni-btn-open-xfer').onclick = function () { openTransferModal(active.id); };
    document.getElementById('ni-btn-add-card').onclick = function () { openCardStyleModal(null); };
    document.getElementById('ni-btn-edit-style').onclick = function () { openCardStyleModal(active.id); };
    document.getElementById('ni-btn-add-tx').onclick = function () { openAddCardTxModal(active.id); };
    var sInput = document.getElementById('ni-tx-search');
    if (sInput) sInput.oninput = function () {
      NI.txSearch = sInput.value;
      saveNi();
      renderDebitDrawer();
      var ref = document.getElementById('ni-tx-search');
      if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
    };
  }

  function openDebitDrawer(cardId) {
    if (cardId) {
      var idx = NI.accounts.findIndex(function (a) { return a.id === cardId; });
      if (idx >= 0) NI.deckIdx = idx;
    }
    debitDrawerOpen = true;
    document.body.classList.toggle('ni-priv-on', !!NI.privacy);
    renderDebitDrawer();
  }

  /* ============================================================
     4. Sub-Modals (Transfer, Gaya Kartu, Tambah Tx, Tandai Lunas)
     ============================================================ */
  function closeSubModal() {
    var b = document.getElementById('ni-submodal-backdrop');
    if (b) { b.classList.add('ni-hidden'); b.innerHTML = ''; }
  }

  function openTransferModal(defaultFromId) {
    var b = document.getElementById('ni-submodal-backdrop');
    if (!b) return;
    var cards = NI.accounts;
    var fromId = defaultFromId || cards[0].id;
    var toObj = cards.find(function (c) { return c.id !== fromId; }) || cards[0];
    var opts = function (sel) {
      return cards.map(function (c) {
        var bal = cardStats(c, NI.debitMonth || niYmFromState()).bal;
        return '<option value="' + escHtml(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + escHtml(c.bank + ' — ' + c.name + ' (' + fmtRp(bal) + ')') + '</option>';
      }).join('');
    };
    b.classList.remove('ni-hidden');
    b.innerHTML =
      '<div class="ni-submodal">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:16px;">Transfer Antar Kartu</strong><button type="button" class="ni-icon-btn" id="ni-m-close">✕</button></div>' +
        '<p style="margin:6px 0 0;font-size:12px;color:var(--text-muted);">Saldo berpindah antar kartu tanpa dihitung sebagai pengeluaran baru (anti double-count).</p>' +
        '<form class="ni-form-stack" id="ni-xfer-form" novalidate>' +
          '<div class="ni-field"><label for="ni-xf-from">Dari Kartu</label><select class="ni-select" id="ni-xf-from">' + opts(fromId) + '</select></div>' +
          '<div class="ni-field"><label for="ni-xf-to">Ke Kartu</label><select class="ni-select" id="ni-xf-to">' + opts(toObj.id) + '</select></div>' +
          '<div class="ni-field"><label for="ni-xf-amt">Nominal (Rp)</label><input class="ni-input mono" id="ni-xf-amt" type="text" inputmode="numeric" placeholder="500000" value="500000"/></div>' +
          '<div class="ni-field"><label for="ni-xf-date">Tanggal</label><input class="ni-input" id="ni-xf-date" type="date" value="' + escHtml((NI.debitMonth || niYmFromState()) + '-06') + '"/></div>' +
          '<div class="ni-field"><label for="ni-xf-note">Catatan (opsional)</label><input class="ni-input" id="ni-xf-note" type="text" placeholder="Top up kantong belanja"/></div>' +
          '<div class="ni-err" id="ni-xf-err"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
            '<button type="button" class="ni-btn" id="ni-m-cancel">Batal</button>' +
            '<button type="submit" class="ni-btn ni-btn-primary">Kirim Transfer</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.getElementById('ni-m-close').onclick = closeSubModal;
    document.getElementById('ni-m-cancel').onclick = closeSubModal;
    b.onclick = function (e) { if (e.target === b) closeSubModal(); };
    document.getElementById('ni-xfer-form').onsubmit = function (e) {
      e.preventDefault();
      var fId = document.getElementById('ni-xf-from').value;
      var tId = document.getElementById('ni-xf-to').value;
      var amt = parseRp(document.getElementById('ni-xf-amt').value);
      var dt = document.getElementById('ni-xf-date').value || ((NI.debitMonth || niYmFromState()) + '-06');
      var note = document.getElementById('ni-xf-note').value.trim();
      var err = document.getElementById('ni-xf-err');
      if (fId === tId) { err.textContent = 'Kartu asal dan tujuan harus berbeda.'; return; }
      if (amt <= 0) { err.textContent = 'Masukkan nominal transfer lebih dari Rp 0.'; return; }
      var fAcct = cards.find(function (c) { return c.id === fId; });
      var tAcct = cards.find(function (c) { return c.id === tId; });
      var avail = cardStats(fAcct, dt.slice(0, 7)).bal;
      if (amt > avail) { err.textContent = 'Saldo kartu asal (' + fmtRp(avail) + ') tidak mencukupi.'; return; }
      var xid = 'xf-' + Date.now();
      NI.debitTxs.unshift(
        { id: xid + '-out', acctId: fId, d: dt, t: '-', amt: amt, cat: 'Transfer', note: note || ('Ke ' + tAcct.name), xferId: xid },
        { id: xid + '-in', acctId: tId, d: dt, t: '+', amt: amt, cat: 'Transfer', note: note || ('Dari ' + fAcct.name), xferId: xid }
      );
      NI.debitMonth = dt.slice(0, 7);
      saveNi();
      closeSubModal();
      renderDebitDrawer();
      showNiToast('Transfer ' + fmtRp(amt) + ' ke ' + tAcct.name + ' berhasil (total aset tetap).');
    };
  }

  function openCardStyleModal(editId) {
    var b = document.getElementById('ni-submodal-backdrop');
    if (!b) return;
    var existing = editId ? NI.accounts.find(function (c) { return c.id === editId; }) : null;
    var draft = existing ? Object.assign({}, existing) : {
      id: 'card-' + Date.now(), preset: 'seabank', bank: 'SeaBank', name: 'Kantong Baru',
      network: 'GPN', last4: String(Math.floor(1000 + Math.random() * 8999)), exp: '08/30', openBal: 1000000, monthlyBudget: 2500000, customColor: null
    };
    b.classList.remove('ni-hidden');
    function draw() {
      var presetsHtml = Object.keys(CARD_PRESETS).map(function (k) {
        var p = CARD_PRESETS[k];
        return '<button type="button" class="ni-preset-chip' + (draft.preset === k ? ' is-on' : '') + '" data-ni-preset="' + k + '"><span class="ni-swatch" style="background:' + p.swatch + ';"></span><span>' + escHtml(p.label) + '</span></button>';
      }).join('');
      var swHtml = draft.preset === 'custom' ? ('<div class="ni-field"><label>Warna Kustom</label><div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        CUSTOM_SWATCHES.map(function (sw) {
          return '<button type="button" class="ni-preset-chip' + (draft.customColor === sw.hex ? ' is-on' : '') + '" style="padding:5px 9px;" data-ni-sw="' + sw.hex + '"><span class="ni-swatch" style="background:' + sw.hex + ';"></span><span>' + escHtml(sw.name) + '</span></button>';
        }).join('') + '</div></div>') : '';
      b.innerHTML =
        '<div class="ni-submodal">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:16px;">' + (existing ? 'Ubah Gaya Kartu' : 'Tambah Kartu Debit') + '</strong><button type="button" class="ni-icon-btn" id="ni-m-close">✕</button></div>' +
          '<div class="ni-form-stack">' +
            '<div class="ni-field"><label>Pilih Preset Bank Indonesia</label><div class="ni-preset-grid">' + presetsHtml + '</div></div>' +
            swHtml +
            '<div class="ni-field"><label for="ni-cs-name">Nama Kantong / Alias</label><input class="ni-input" id="ni-cs-name" value="' + escHtml(draft.name) + '"/></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
              '<div class="ni-field"><label for="ni-cs-last4">4 Digit Akhir</label><input class="ni-input mono" id="ni-cs-last4" maxlength="4" value="' + escHtml(draft.last4) + '"/></div>' +
              '<div class="ni-field"><label for="ni-cs-exp">Masa Berlaku</label><input class="ni-input mono" id="ni-cs-exp" value="' + escHtml(draft.exp) + '"/></div>' +
            '</div>' +
            (!existing ? '<div class="ni-field"><label for="ni-cs-bal">Saldo Awal (Rp)</label><input class="ni-input mono" id="ni-cs-bal" value="' + escHtml(draft.openBal) + '"/></div>' : '') +
            '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
              '<button type="button" class="ni-btn" id="ni-m-cancel">Batal</button>' +
              '<button type="button" class="ni-btn ni-btn-primary" id="ni-cs-save">Simpan Kartu</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.getElementById('ni-m-close').onclick = closeSubModal;
      document.getElementById('ni-m-cancel').onclick = closeSubModal;
      b.querySelectorAll('[data-ni-preset]').forEach(function (btn) {
        btn.onclick = function () {
          var k = btn.getAttribute('data-ni-preset');
          draft.preset = k;
          draft.bank = CARD_PRESETS[k].bank;
          draft.network = CARD_PRESETS[k].network;
          if (k === 'custom' && !draft.customColor) draft.customColor = CUSTOM_SWATCHES[0].hex;
          draw();
        };
      });
      b.querySelectorAll('[data-ni-sw]').forEach(function (btn) {
        btn.onclick = function () { draft.customColor = btn.getAttribute('data-ni-sw'); draw(); };
      });
      document.getElementById('ni-cs-save').onclick = function () {
        draft.name = document.getElementById('ni-cs-name').value.trim() || draft.name;
        draft.last4 = (document.getElementById('ni-cs-last4').value.replace(/\D/g, '') + '0000').slice(0, 4);
        draft.exp = document.getElementById('ni-cs-exp').value.trim() || '09/29';
        if (existing) Object.assign(existing, draft);
        else {
          draft.openBal = parseRp(document.getElementById('ni-cs-bal').value);
          NI.accounts.push(draft);
          NI.deckIdx = NI.accounts.length - 1;
        }
        saveNi();
        closeSubModal();
        renderDebitDrawer();
      };
    }
    b.onclick = function (e) { if (e.target === b) closeSubModal(); };
    draw();
  }

  function openAddCardTxModal(acctId) {
    var b = document.getElementById('ni-submodal-backdrop');
    if (!b) return;
    var acct = NI.accounts.find(function (c) { return c.id === acctId; }) || NI.accounts[0];
    b.classList.remove('ni-hidden');
    b.innerHTML =
      '<div class="ni-submodal">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:16px;">Catat Transaksi · ' + escHtml(acct.name) + '</strong><button type="button" class="ni-icon-btn" id="ni-m-close">✕</button></div>' +
        '<form class="ni-form-stack" id="ni-tx-form" novalidate>' +
          '<div class="ni-field"><label for="ni-at-dir">Jenis Mutasi</label><select class="ni-select" id="ni-at-dir"><option value="-">Pengeluaran (−)</option><option value="+">Pemasukan (+)</option></select></div>' +
          '<div class="ni-field"><label for="ni-at-amt">Nominal (Rp)</label><input class="ni-input mono" id="ni-at-amt" type="text" inputmode="numeric" value="150000"/></div>' +
          '<div class="ni-field"><label for="ni-at-note">Catatan</label><input class="ni-input" id="ni-at-note" placeholder="Kopi &amp; makan siang" required/></div>' +
          '<div class="ni-field"><label for="ni-at-date">Tanggal</label><input class="ni-input" id="ni-at-date" type="date" value="' + escHtml((NI.debitMonth || niYmFromState()) + '-06') + '"/></div>' +
          '<div class="ni-err" id="ni-at-err"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;"><button type="button" class="ni-btn" id="ni-m-cancel">Batal</button><button type="submit" class="ni-btn ni-btn-primary">Simpan</button></div>' +
        '</form>' +
      '</div>';
    document.getElementById('ni-m-close').onclick = closeSubModal;
    document.getElementById('ni-m-cancel').onclick = closeSubModal;
    b.onclick = function (e) { if (e.target === b) closeSubModal(); };
    document.getElementById('ni-tx-form').onsubmit = function (e) {
      e.preventDefault();
      var dir = document.getElementById('ni-at-dir').value;
      var amt = parseRp(document.getElementById('ni-at-amt').value);
      var note = document.getElementById('ni-at-note').value.trim();
      var dt = document.getElementById('ni-at-date').value || ((NI.debitMonth || niYmFromState()) + '-06');
      if (amt <= 0 || !note) { document.getElementById('ni-at-err').textContent = 'Isi nominal & catatan.'; return; }
      NI.debitTxs.unshift({ id: 'ntx-' + Date.now(), acctId: acct.id, d: dt, t: dir, amt: amt, cat: dir === '+' ? 'Pemasukan' : 'Lainnya', note: note });
      if (typeof kasLinked === 'function' && kasLinked()) {
        kasLinked().tx.push({ id: 'kni-' + Date.now(), d: dt, t: dir, amt: amt, cat: dir === '+' ? 'Pemasukan' : 'Lainnya', note: note + ' (' + acct.bank + ')' });
        if (typeof save === 'function') save();
        if (typeof renderAll === 'function') renderAll();
      }
      NI.debitMonth = dt.slice(0, 7);
      saveNi();
      closeSubModal();
      renderDebitDrawer();
      showNiToast('Transaksi ' + fmtRp(amt) + ' dicatat ke ' + acct.name + '.');
    };
  }

  /* ============================================================
     5. Ruang Bills Opt-In di Jadwal Tagihan (Baca Langsung S.items / occ())
     ============================================================ */
  function collectMonthBills(ym) {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.items) || typeof occ !== 'function') return [];
    var y = parseInt(ym.slice(0, 4), 10);
    var out = [];
    S.items.forEach(function (it) {
      occ(it, y).forEach(function (t) {
        var iso = (typeof isoD === 'function') ? isoD(t) : new Date(t).toISOString().slice(0, 10);
        if (iso.slice(0, 7) !== ym) return;
        var key = it.id + '|' + iso;
        if (S.skip && S.skip[key]) return;
        var pr = (typeof priceAt === 'function') ? priceAt(it, t) : (it.price || 0);
        var paid = !!(S.paid && S.paid[key]);
        var assignCardId = NI.cardAssignments[key] || NI.accounts[0].id;
        out.push({
          key: key,
          item: it,
          iso: iso,
          day: parseInt(iso.slice(8, 10), 10),
          price: pr,
          paid: paid,
          cardId: assignCardId,
          icon: billIcon(it.name, it.cat)
        });
      });
    });
    if (NI.billsSort === 'amount') out.sort(function (a, b) { return b.price - a.price; });
    else if (NI.billsSort === 'status') out.sort(function (a, b) { return (a.paid ? 1 : 0) - (b.paid ? 1 : 0) || (a.day - b.day); });
    else out.sort(function (a, b) { return a.day - b.day; });
    return out;
  }

  function openMarkPaidModal(bill) {
    var b = document.getElementById('ni-submodal-backdrop');
    if (!b || !bill) return;
    var defaultCard = NI.accounts.find(function (c) { return c.id === bill.cardId; }) || NI.accounts[0];
    var opts = NI.accounts.map(function (c) {
      var bal = cardStats(c, bill.iso.slice(0, 7)).bal;
      return '<option value="' + escHtml(c.id) + '"' + (c.id === defaultCard.id ? ' selected' : '') + '>' + escHtml(c.bank + ' — ' + c.name + ' (' + fmtRp(bal) + ')') + '</option>';
    }).join('');
    b.classList.remove('ni-hidden');
    b.innerHTML =
      '<div class="ni-submodal">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:16px;">Tandai Lunas · ' + escHtml(bill.item.name) + '</strong><button type="button" class="ni-icon-btn" id="ni-m-close">✕</button></div>' +
        '<p style="margin:6px 0 0;font-size:12px;color:var(--text-muted);">Jatuh tempo ' + escHtml(bill.iso) + ' · Saldo kartu pembayar &amp; tabel Jadwal Tagihan asli ikut terbarui.</p>' +
        '<form class="ni-form-stack" id="ni-pay-form" novalidate>' +
          '<div class="ni-field"><label for="ni-bp-amt">Nominal Dibayar (Rp) — ubah jika berbeda</label><input class="ni-input mono" id="ni-bp-amt" type="text" inputmode="numeric" value="' + escHtml(bill.price) + '"/></div>' +
          '<div class="ni-field"><label for="ni-bp-card">Sumber Kartu Debit Pembayar</label><select class="ni-select" id="ni-bp-card">' + opts + '</select></div>' +
          '<div class="ni-err" id="ni-bp-err"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
            '<button type="button" class="ni-btn" id="ni-m-cancel">Batal</button>' +
            '<button type="submit" class="ni-btn ni-btn-primary">✓ Konfirmasi Lunas</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.getElementById('ni-m-close').onclick = closeSubModal;
    document.getElementById('ni-m-cancel').onclick = closeSubModal;
    b.onclick = function (e) { if (e.target === b) closeSubModal(); };
    document.getElementById('ni-pay-form').onsubmit = function (e) {
      e.preventDefault();
      var amt = parseRp(document.getElementById('ni-bp-amt').value);
      var cardId = document.getElementById('ni-bp-card').value;
      var card = NI.accounts.find(function (c) { return c.id === cardId; });
      if (amt <= 0) { document.getElementById('ni-bp-err').textContent = 'Nominal harus lebih dari Rp 0.'; return; }

      var dtxId = 'btx-' + Date.now();
      var ktxId = 'kbill-' + Date.now();
      var prevPaid = !!(S.paid && S.paid[bill.key]);
      var prevReal = (S.real && S.real[bill.key]) ? Object.assign({}, S.real[bill.key]) : null;
      var prevAssign = NI.cardAssignments[bill.key];

      NI.cardAssignments[bill.key] = cardId;
      NI.debitTxs.unshift({
        id: dtxId,
        acctId: cardId,
        d: bill.iso,
        t: '-',
        amt: amt,
        cat: bill.item.cat || 'Tagihan',
        note: 'Pelunasan ' + bill.item.name,
        billKey: bill.key
      });

      if (!S.paid) S.paid = {};
      if (!S.real) S.real = {};
      S.paid[bill.key] = true;
      var kl = (typeof kasLinked === 'function') ? kasLinked() : null;
      if (kl && Array.isArray(kl.tx)) {
        kl.tx.push({ id: ktxId, d: bill.iso, t: '-', amt: amt, cat: bill.item.cat || 'Tagihan', note: bill.item.name + (card ? ' (' + card.bank + ')' : '') });
        S.real[bill.key] = { tx: ktxId };
      }

      if (typeof save === 'function') save();
      saveNi();
      closeSubModal();
      if (typeof renderAll === 'function') renderAll();
      syncBillsOptIn();

      showNiToast(bill.item.name + ' lunas via ' + (card ? card.name : 'Debit') + ' (' + fmtRp(amt) + ')', 'Urungkan', function () {
        NI.debitTxs = NI.debitTxs.filter(function (x) { return x.id !== dtxId; });
        if (prevPaid) S.paid[bill.key] = true; else delete S.paid[bill.key];
        if (prevReal) S.real[bill.key] = prevReal; else delete S.real[bill.key];
        if (prevAssign) NI.cardAssignments[bill.key] = prevAssign; else delete NI.cardAssignments[bill.key];
        if (kl && Array.isArray(kl.tx)) kl.tx = kl.tx.filter(function (x) { return x.id !== ktxId; });
        if (typeof save === 'function') save();
        saveNi();
        if (typeof renderAll === 'function') renderAll();
        syncBillsOptIn();
      });
    };
  }

  function renderBillsInto(containerId) {
    var root = document.getElementById(containerId);
    if (!root) return;
    var ym = NI.billsMonth || niYmFromState();
    var list = collectMonthBills(ym);
    var total = 0, paidAmt = 0, paidCnt = 0;
    list.forEach(function (b) {
      total += b.price;
      if (b.paid) { paidAmt += b.price; paidCnt += 1; }
    });
    var rem = Math.max(0, total - paidAmt);
    var pct = list.length ? Math.round((paidCnt / list.length) * 100) : 0;

    if (!NI.selectedCalIso || NI.selectedCalIso.slice(0, 7) !== ym) {
      NI.selectedCalIso = list.length ? list[0].iso : (ym + '-01');
    }

    var toolbar =
      '<div class="ni-bills-toolbar">' +
        '<div class="ni-month-nav">' +
          '<button type="button" class="ni-icon-btn" data-ni-bmon="-1" aria-label="Bulan sebelumnya">‹</button>' +
          '<strong>' + escHtml(ymLabel(ym)) + '</strong>' +
          '<button type="button" class="ni-icon-btn" data-ni-bmon="1" aria-label="Bulan berikutnya">›</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<select class="ni-select" data-ni-bsort style="width:auto;min-height:34px;padding:4px 10px;font-size:12px;">' +
            '<option value="due"' + (NI.billsSort === 'due' ? ' selected' : '') + '>Urut: Jatuh Tempo</option>' +
            '<option value="amount"' + (NI.billsSort === 'amount' ? ' selected' : '') + '>Urut: Nominal Terbesar</option>' +
            '<option value="status"' + (NI.billsSort === 'status' ? ' selected' : '') + '>Urut: Status</option>' +
          '</select>' +
          '<div class="ni-bar-seg">' +
            '<button type="button" class="ni-bar-btn' + (NI.billsView === 'stack' ? ' is-active' : '') + '" data-ni-bview="stack">Kartu (Stack)</button>' +
            '<button type="button" class="ni-bar-btn' + (NI.billsView === 'calendar' ? ' is-active' : '') + '" data-ni-bview="calendar">Kalender</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var summary =
      '<div class="ni-bills-summary">' +
        '<div>' +
          '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);">SISA BAYAR BULAN INI</div>' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:2px;">' +
            '<span class="ni-sisa-val ni-sensitive">' + escHtml(fmtRp(rem)) + '</span>' +
            '<span class="ni-pct-pill">' + pct + '% lunas (' + paidCnt + '/' + list.length + ')</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;">' +
          '<div><div style="color:var(--text-muted);font-size:11px;">Total Tagihan</div><strong class="ni-sensitive mono">' + escHtml(fmtRp(total)) + '</strong></div>' +
          '<div><div style="color:var(--text-muted);font-size:11px;">Sudah Dibayar</div><strong class="ni-sensitive mono" style="color:var(--emerald)">' + escHtml(fmtRp(paidAmt)) + '</strong></div>' +
        '</div>' +
      '</div>';

    function renderBillCard(b) {
      var isOpen = NI.expandedBillKey === b.key;
      var card = NI.accounts.find(function (c) { return c.id === b.cardId; }) || NI.accounts[0];
      var cyc = (typeof every === 'function') ? every(b.item) : ('tiap ' + (b.item.n || 1) + ' ' + (b.item.unit || 'bulan'));
      return '<div class="ni-bill-card' + (isOpen ? ' is-open' : '') + (b.paid ? ' is-paid' : '') + '">' +
        '<button type="button" class="ni-bill-head" data-ni-expand="' + escHtml(b.key) + '">' +
          '<div style="display:flex;align-items:center;gap:11px;min-width:0;">' +
            '<span class="ni-bill-icon" style="background:' + b.icon.color + ';"><svg width="18" height="18" viewBox="0 0 24 24">' + b.icon.svg + '</svg></span>' +
            '<div style="min-width:0;">' +
              '<div style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escHtml(b.item.name) + '</div>' +
              '<div style="font-size:11.5px;color:var(--text-muted);">' + escHtml(b.iso) + ' · ' + escHtml(cyc) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:right;flex-shrink:0;">' +
            '<div class="ni-sensitive mono" style="font-size:13.5px;font-weight:800;">' + escHtml(fmtRp(b.price)) + '</div>' +
            '<span style="font-size:11px;font-weight:700;color:' + (b.paid ? 'var(--emerald)' : 'var(--amber)') + ';">' + (b.paid ? 'Lunas ✓' : ('Tgl ' + b.day)) + '</span>' +
          '</div>' +
        '</button>' +
        '<div class="ni-bill-body">' +
          '<div style="font-size:12px;color:var(--text-muted);display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span>Kategori: <strong>' + escHtml(b.item.cat || 'Tagihan') + '</strong></span>' +
            '<span>Kartu pembayar: <strong>' + escHtml(card.bank + ' · ' + card.name) + '</strong></span>' +
          '</div>' +
          '<div class="ni-bill-actions">' +
            (b.paid
              ? '<span style="font-size:12px;font-weight:700;color:var(--emerald);">Sudah tercatat lunas di tabel &amp; kas</span>'
              : '<button type="button" class="ni-btn ni-btn-primary" data-ni-pay="' + escHtml(b.key) + '">Tandai Lunas</button>') +
          '</div>' +
        '</div>' +
      '</div>';
    }

    var viewHtml = '';
    if (NI.billsView === 'stack') {
      viewHtml = '<div class="ni-bills-stack">' + (list.length ? list.map(renderBillCard).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Tidak ada jadwal tagihan di bulan ini.</div>') + '</div>';
    } else {
      var y = parseInt(ym.slice(0, 4), 10);
      var mIdx = parseInt(ym.slice(5, 7), 10) - 1;
      var firstDay = (new Date(Date.UTC(y, mIdx, 1)).getUTCDay() + 6) % 7;
      var daysInMonth = new Date(Date.UTC(y, mIdx + 1, 0)).getUTCDate();
      var byDay = {};
      list.forEach(function (b) { (byDay[b.iso] = byDay[b.iso] || []).push(b); });
      var cells = [];
      for (var e = 0; e < firstDay; e++) cells.push('<div class="ni-cal-cell is-empty"></div>');
      for (var d = 1; d <= daysInMonth; d++) {
        var iso = ym + '-' + pad2(d);
        var dayBills = byDay[iso] || [];
        var badges = dayBills.slice(0, 2).map(function (b) {
          return '<span class="ni-cal-dot" style="background:' + b.icon.color + ';" title="' + escHtml(b.item.name) + '"><svg width="11" height="11" viewBox="0 0 24 24">' + b.icon.svg + '</svg></span>';
        }).join('') + (dayBills.length > 2 ? '<span style="font-size:10px;font-weight:800;color:var(--text-muted);">+' + (dayBills.length - 2) + '</span>' : '');
        cells.push('<button type="button" class="ni-cal-cell' + (NI.selectedCalIso === iso ? ' is-selected' : '') + '" data-ni-calday="' + iso + '"><span class="ni-cal-day">' + d + '</span><span class="ni-cal-badges">' + badges + '</span></button>');
      }
      var selBills = byDay[NI.selectedCalIso] || [];
      viewHtml = '<div class="ni-cal-layout">' +
        '<div class="ni-panel" style="padding:12px;">' +
          '<div class="ni-cal-weekdays"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span></div>' +
          '<div class="ni-cal-grid">' + cells.join('') + '</div>' +
        '</div>' +
        '<div class="ni-panel" style="padding:12px;">' +
          '<div style="font-size:13px;font-weight:800;margin-bottom:8px;">Tagihan ' + escHtml(NI.selectedCalIso) + '</div>' +
          (selBills.length ? ('<div class="ni-bills-stack">' + selBills.map(renderBillCard).join('') + '</div>') : '<div style="font-size:12px;color:var(--text-muted);padding:10px 0;">Tidak ada tagihan pada tanggal ini. Pilih tanggal dengan lencana warna.</div>') +
        '</div>' +
      '</div>';
    }

    root.innerHTML = '<div class="ni-bills-wrap">' + toolbar + summary + viewHtml + '</div>';

    root.querySelectorAll('[data-ni-bmon]').forEach(function (btn) {
      btn.onclick = function () {
        NI.billsMonth = shiftYm(ym, parseInt(btn.getAttribute('data-ni-bmon'), 10));
        saveNi();
        syncBillsOptIn();
      };
    });
    var sEl = root.querySelector('[data-ni-bsort]');
    if (sEl) sEl.onchange = function () { NI.billsSort = sEl.value; saveNi(); syncBillsOptIn(); };
    root.querySelectorAll('[data-ni-bview]').forEach(function (btn) {
      btn.onclick = function () { NI.billsView = btn.getAttribute('data-ni-bview'); saveNi(); syncBillsOptIn(); };
    });
    root.querySelectorAll('[data-ni-expand]').forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute('data-ni-expand');
        NI.expandedBillKey = (NI.expandedBillKey === k) ? '' : k;
        saveNi();
        syncBillsOptIn();
      };
    });
    root.querySelectorAll('[data-ni-calday]').forEach(function (btn) {
      btn.onclick = function () {
        NI.selectedCalIso = btn.getAttribute('data-ni-calday');
        saveNi();
        syncBillsOptIn();
      };
    });
    root.querySelectorAll('[data-ni-pay]').forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute('data-ni-pay');
        var target = list.find(function (b) { return b.key === k; });
        openMarkPaidModal(target);
      };
    });
  }

  function syncBillsOptIn() {
    var on = !!NI.billsOptIn;
    // Desktop Jadwal
    var jadCard = document.querySelector('#browser-shell #jadwal-card');
    var dBtn = document.getElementById('ni-desk-bills-toggle');
    if (dBtn) {
      dBtn.classList.toggle('is-on', on);
      dBtn.textContent = on ? '← Kembali ke Tabel Asli' : 'Tampilan Kartu & Kalender';
    }
    if (jadCard) {
      ['.guide-drawer', '#jadwal-scroll-wrap', '#jadwal-empty-msg'].forEach(function (sel) {
        var el = jadCard.querySelector(sel);
        if (el) el.classList.toggle('ni-hidden', on);
      });
      var dRoot = document.getElementById('ni-desk-bills-root');
      if (!dRoot) {
        dRoot = document.createElement('div');
        dRoot.id = 'ni-desk-bills-root';
        jadCard.appendChild(dRoot);
      }
      dRoot.classList.toggle('ni-hidden', !on);
      if (on) renderBillsInto('ni-desk-bills-root');
    }

    // APK Jadwal
    var mJad = document.querySelector('#mobile-app-shell #m-jad-pane-list');
    var mBtn = document.getElementById('ni-apk-bills-toggle');
    if (mBtn) {
      mBtn.classList.toggle('is-on', on);
      mBtn.textContent = on ? '← Kembali ke Tabel Asli' : 'Tampilan Kartu & Kalender';
    }
    if (mJad) {
      Array.prototype.forEach.call(mJad.children, function (ch) {
        if (ch.id === 'ni-apk-bills-toggle-bar' || ch.id === 'ni-apk-bills-root') return;
        ch.classList.toggle('ni-hidden', on);
      });
      var mRoot = document.getElementById('ni-apk-bills-root');
      if (!mRoot) {
        mRoot = document.createElement('div');
        mRoot.id = 'ni-apk-bills-root';
        mJad.appendChild(mRoot);
      }
      mRoot.classList.toggle('ni-hidden', !on);
      if (on) renderBillsInto('ni-apk-bills-root');
    }
  }

  /* ============================================================
     6. Boot & Hook Render Siklus Aplikasi Asli
     ============================================================ */
  function bindBarControls() {
    var bDesk = document.getElementById('ni-sw-desktop');
    var bApk = document.getElementById('ni-sw-apk');
    var bTheme = document.getElementById('ni-sw-theme');
    var bReset = document.getElementById('ni-btn-reset');
    if (bDesk) bDesk.onclick = function () { if (typeof setShellMode === 'function') setShellMode('browser', true, true); niSyncAll(); };
    if (bApk) bApk.onclick = function () { if (typeof setShellMode === 'function') setShellMode('mobile-app', true, true); niSyncAll(); };
    if (bTheme) bTheme.onclick = function () {
      var cur = (typeof themeCur === 'function') ? themeCur() : (document.documentElement.getAttribute('data-theme') || 'light');
      var nxt = (cur === 'dark') ? 'light' : 'dark';
      if (typeof setTheme === 'function') setTheme(nxt);
      bTheme.textContent = nxt === 'dark' ? 'Tema: Gelap' : 'Tema: Terang';
      setTimeout(syncTopBar, 60);
    };
    if (bReset) bReset.onclick = function () {
      if (typeof window.__RK_NI_RESET__ === 'function') window.__RK_NI_RESET__();
    };
  }

  function niSyncAll() {
    document.body.classList.toggle('ni-priv-on', !!NI.privacy);
    syncTopBar();
    injectEntryPoints();
    syncBillsOptIn();
    if (debitDrawerOpen) renderDebitDrawer();
  }

  // Bungkus renderAll & renderMobileApp secara non-invasif
  if (typeof window.renderAll === 'function') {
    var origRenderAll = window.renderAll;
    window.renderAll = function () {
      var res = origRenderAll.apply(this, arguments);
      niSyncAll();
      return res;
    };
  }
  if (typeof window.renderMobileApp === 'function') {
    var origRenderMob = window.renderMobileApp;
    window.renderMobileApp = function () {
      var res = origRenderMob.apply(this, arguments);
      niSyncAll();
      return res;
    };
  }
  if (typeof window.setShellMode === 'function') {
    var origShell = window.setShellMode;
    window.setShellMode = function () {
      var res = origShell.apply(this, arguments);
      setTimeout(niSyncAll, 0);
      return res;
    };
  }

  bindBarControls();
  niSyncAll();
})();
</script>`;

html = html.replace('</head>', () => PROTO_CSS + '\n</head>');
html = html.replace(/<body([^>]*)>/, (m, attrs) => '<body' + attrs + '>\n' + PROTO_DOM);
const lastBodyClose = html.lastIndexOf('</body>');
if (lastBodyClose < 0) throw new Error('Closing </body> not found');
html = html.slice(0, lastBodyClose) + PROTO_SCRIPT + '\n' + html.slice(lastBodyClose);

fs.writeFileSync(OUT_HTML, html, 'utf8');
console.log('Generated:', path.relative(ROOT, OUT_HTML), '(' + Buffer.byteLength(html, 'utf8') + ' bytes)');
