const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { load: loadRebalance } = require('../rebalance/harness.js');

const ROOT = path.join(__dirname, '..', '..');

function loadIbkrFlip(storage = {}) {
  let h = fs.readFileSync(path.join(ROOT, 'tools', 'ibkr-flip', 'index.html'), 'utf8')
    .replace('<script src="../bridge.js"></script>', '')
    .replace(/<link[^>]*href="https?:[^"]*"[^>]*>/g, '');
  const dom = new JSDOM(h, { url: 'http://localhost/tools/ibkr-flip/index.html', runScripts: 'dangerously', pretendToBeVisual: true });
  const w = dom.window;
  Object.entries(storage).forEach(([k, v]) => w.localStorage.setItem(k, v));
  const errs = [];
  w.addEventListener('error', (e) => errs.push(e.message));
  return { dom, w, $: (id) => w.document.getElementById(id), errs };
}

(async () => {
  // =========================================================================
  // 1. IBKR vs FLIP — Flow, Verdict, Head-to-Head, Presets, & Table Click
  // =========================================================================
  {
    const { w, $, errs } = loadIbkrFlip();
    const doc = w.document;

    // Panel verdict & CTA Rebalance ada di atas fold
    assert($('verdict'), 'Verdict banner #verdict harus ada');
    assert($('verdict').textContent.includes('Hemat'), 'Verdict harus menampilkan selisih Hemat');
    assert($('btn-sync-rebalance'), 'Tombol CTA #btn-sync-rebalance harus ada');
    assert($('link-status-pill'), 'Status pill #link-status-pill harus ada di header');

    // Mode segmented control (Sekali Transfer vs Multi-kurs DCA)
    const multiBtn = doc.querySelector('[data-mode="multi"]');
    const singleBtn = doc.querySelector('[data-mode="single"]');
    assert(multiBtn && singleBtn, 'Segmented control mode transfer harus ada');
    multiBtn.click();
    assert.strictEqual($('mOn').checked, true, 'Klik tab Multi-kurs harus mengaktifkan #mOn');
    assert.strictEqual($('mBox').hidden, false, '#mBox harus tampil pada mode Multi-kurs');
    singleBtn.click();
    assert.strictEqual($('mOn').checked, false, 'Klik tab Sekali Transfer harus mematikan #mOn');

    // Quick preset chip 5.000.000
    const preset5 = doc.querySelector('[data-amt-preset="5000000"]');
    assert(preset5, 'Preset nominal Rp 5 jt harus ada');
    preset5.click();
    assert.strictEqual($('amt').value, '5.000.000', 'Klik preset 5 jt mengisi #amt');

    // Head-to-Head grid menampilkan kartu pemenang (.row.win .nm) & perbandingan Flip vs Crypto
    assert(doc.querySelector('#results .h2h-grid'), '#results harus memakai grid Head-to-Head');
    const winCard = doc.querySelector('#results .row.win .nm');
    assert(winCard && /USDC|Flip/.test(winCard.textContent), 'Kartu pemenang .row.win .nm harus terisi');
    assert(doc.querySelectorAll('#results .h2h-row').length >= 4, 'Kartu Head-to-Head harus memuat baris rincian terstruktur');

    // Klik jaringan lain di kartu kripto tidak merusak pemenang
    const baseNetBtn = doc.querySelector('[data-net-pick="1"]');
    if (baseNetBtn) {
      baseNetBtn.click();
      assert(doc.querySelector('#results').textContent.includes('Base'), 'Klik pill jaringan Base menampilkan rincian Base');
    }

    // CTA Sinkron ke Rebalance
    $('btn-sync-rebalance').click();
    assert.strictEqual($('linkOn').checked, true, 'Klik CTA menyalakan #linkOn');
    const route = JSON.parse(w.localStorage.getItem('rk-xroute'));
    assert(route && route.on && route.rate > 0, 'CTA menulis rute valid ke localStorage["rk-xroute"]');

    // Klik baris tabel sensitivitas 10.000.000
    const row10m = doc.querySelector('#tbl tr[data-row-amt="10000000"]');
    assert(row10m, 'Tabel sensitivitas harus punya baris klik untuk 10 jt & kolom Hemat');
    assert(doc.querySelector('#tbl th:last-child').textContent.includes('Hemat'), 'Tabel sensitivitas harus memiliki kolom Hemat');
    row10m.click();
    assert.strictEqual($('amt').value, '10.000.000', 'Klik baris tabel 10 jt mengubah nominal input');
    assert.strictEqual(JSON.parse(w.localStorage.getItem('rk-xroute')).X, 10000000, 'rk-xroute otomatis terupdate ke 10 jt');

    // Flip input langsung terlihat tanpa terkunci di <details> tertutup
    assert(!$('flipRate').closest('details:not([open])'), 'Input Flip (#flipRate) harus langsung terbuka untuk memudahkan edit');

    // State round-trip
    const st = w.rkGetState();
    w.rkSetState(st);
    assert.strictEqual(errs.length, 0, 'IBKR vs Flip bebas error JS: ' + errs.join('; '));
    w.close();
  }

  // =========================================================================
  // 2. REBALANCE — Compact Header, Tab Input, Asset Action Table, Result Tabs
  // =========================================================================
  {
    const t = loadRebalance({
      storage: { 'rk-xroute': JSON.stringify({ on: true, name: 'USDC via AVAXC', rate: 17987, pct: 0.006, X: 3000000, t: Date.now() }) },
    });
    t.ev('syncRouteLink()');
    await t.flush();
    const doc = t.w.document;

    // Header route pill sinkron
    assert(t.$('header-route-pill') && /AVAXC/.test(t.$('header-route-pill').textContent), 'Header Rebalance menampilkan status rute AVAXC yang terhubung');

    // Panel kiri ber-tab: Rutin vs Target & Biaya
    const tabRutin = doc.querySelector('[data-reb-in-tab="rutin"]');
    const tabConfig = doc.querySelector('[data-reb-in-tab="config"]');
    assert(tabRutin && tabConfig, 'Panel kiri harus memiliki tab Rutin dan Target & Biaya');
    assert.strictEqual(t.$('pane-input-rutin').hidden, false, 'Tab Rutin aktif default');
    assert.strictEqual(t.$('pane-input-config').hidden, true, 'Tab Target & Biaya tersembunyi awal');
    tabConfig.click();
    assert.strictEqual(t.$('pane-input-config').hidden, false, 'Klik tab Target & Biaya menampilkannya');
    tabRutin.click();

    // Quick-preset dana baru 5.000.000
    const fPreset5 = doc.querySelector('[data-fund-preset="5000000"]');
    assert(fPreset5, 'Quick preset dana baru 5 jt harus ada');
    fPreset5.click();
    await t.flush();
    assert.strictEqual(t.$('monthly-fund').value, '5.000.000', 'Klik preset 5 jt mengisi #monthly-fund');

    // Tabel Alokasi & Aksi Aset merender semua 6 ticker
    const tbody = t.$('asset-action-body');
    assert(tbody, 'Tabel Alokasi & Aksi Aset (#asset-action-body) harus ada');
    const rows = Array.from(tbody.querySelectorAll('tr[data-asset-key]'));
    assert.strictEqual(rows.length, 6, 'Tabel harus merender 6 baris aset (BMRI, BBRI, VOO, VXUS, SMH, NVDA)');
    const txt = tbody.textContent;
    ['BMRI', 'BBRI', 'VOO', 'VXUS', 'SMH', 'NVDA'].forEach((tk) => assert(txt.includes(tk), 'Baris ticker ' + tk + ' tampil'));
    assert(tbody.querySelector('.action-badge'), 'Badge aksi (BELI / TABUNG ETF / TAHAN / OVERWEIGHT) harus ter-render');

    // Filter aset
    doc.querySelector('[data-asset-filter="etf"]').click();
    const visibleEtfRows = Array.from(tbody.querySelectorAll('tr[data-asset-key]')).filter((tr) => !tr.hidden);
    assert.strictEqual(visibleEtfRows.length, 4, 'Filter ETF menampilkan 4 baris ETF');
    doc.querySelector('[data-asset-filter="all"]').click();

    // Result sub-tabs di panel kanan
    const outTimeline = doc.querySelector('[data-reb-out-tab="timeline"]');
    const outCharts = doc.querySelector('[data-reb-out-tab="charts"]');
    const outProj = doc.querySelector('[data-reb-out-tab="projection"]');
    assert(outTimeline && outCharts && outProj, 'Sub-tab hasil kanan (Rencana Bulanan, Visualisasi, Proyeksi) harus ada');
    outCharts.click();
    assert.strictEqual(t.$('pane-out-charts').hidden, false, 'Tab Visualisasi terbuka');
    outProj.click();
    assert.strictEqual(t.$('pane-out-projection').hidden, false, 'Tab Proyeksi terbuka');
    outTimeline.click();

    // Rencana Bulanan: ol bersih (tanpa bullet), step spacing rapi, .fund-row di footer kartu, dan shortfall terstruktur
    assert.strictEqual(t.$('action-timeline').tagName, 'OL', '#action-timeline harus berupa <ol> untuk menampung .timeline-card');
    assert.strictEqual(t.$('shortfall-stock').tagName, 'DIV', '#shortfall-stock harus berupa <div> wadah daftar baris');
    assert.strictEqual(t.$('shortfall-etf').tagName, 'DIV', '#shortfall-etf harus berupa <div> wadah daftar baris');
    const firstCard = t.$('action-timeline').querySelector('.timeline-card');
    assert(firstCard && firstCard.querySelector('.timeline-badge'), 'Kartu bulanan harus merender .timeline-badge');
    const stepsEl = firstCard.querySelector('.timeline-steps');
    const fundRowEl = firstCard.querySelector('.fund-row');
    assert(stepsEl && fundRowEl, 'Kartu bulanan harus memiliki .timeline-steps dan .fund-row');
    assert.ok(Boolean(stepsEl.compareDocumentPosition(fundRowEl) & t.w.Node.DOCUMENT_POSITION_FOLLOWING), '.fund-row berada setelah .timeline-steps');

    // Tab Target & Biaya: Pita Toleransi terkelompok rapi dalam 3 .tol-group (2, 2, 4 baris)
    const tolGroups = Array.from(t.$('tolerance-list').querySelectorAll('.tol-group'));
    assert.strictEqual(tolGroups.length, 3, 'Pita Toleransi harus terkelompok menjadi 3 .tol-group (Parent, Child Saham, Child ETF)');
    assert.deepStrictEqual(tolGroups.map((g) => g.querySelectorAll('.tol-row').length), [2, 2, 4], 'Tiap .tol-group berisi 2, 2, dan 4 .tol-row');

    assert.strictEqual(t.errors.length, 0, 'Rebalance bebas error JS: ' + t.errors.join('; '));
    t.dom.window.close();
  }

  console.log('OK tools_desktop_redesign: Rebalance & IBKR vs Flip desktop redesign lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
