// Verifikasi Tahap 14 (disinkronkan Fase 4): Floating Capsule Dock 4 Tab + Speed-Dial FAB 4-Opsi APK v2
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { boot } = require('./ui.js');

const ROOT = path.resolve(__dirname, '../..');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, errs } = t;

  w.__today = '2026-11-21';
  w.switchYear(2026);
  w.S.startMonth = 10;
  w.S.saldo = 10000000;
  w.S.items = [
    { id: 1401, name: 'Internet Fiber', price: 450000, n: 1, unit: 'bulan', start: '2026-11-15', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
  ];
  w.renderAll();

  // 1. Mode APK aktif & struktur Floating Capsule Dock (#m-dock-pill) + Speed-Dial FAB (#m-rk-fab)
  w.setShellMode('mobile-app');
  const mobShell = $('mobile-app-shell').querySelector('.mob-shell');
  assert(mobShell, 'Mode APK terpasang di #mobile-app-shell .mob-shell');
  const bnav = mobShell.querySelector('.mob-bottom-nav');
  assert(bnav, 'Elemen .mob-bottom-nav ter-render');

  const pill = $('m-dock-pill');
  const slider = $('m-dock-slider');
  assert(pill && slider, 'Kapsul dock #m-dock-pill dan indikator geser #m-dock-slider tersedia');

  const tabs = [...pill.querySelectorAll('.bn-btn')];
  assert.strictEqual(tabs.length, 4, 'Floating Capsule Dock memiliki tepat 4 tab');
  assert.deepStrictEqual(
    tabs.map((el) => el.querySelector('.m-dock-lbl').textContent.trim()),
    ['Home', 'Kartu', 'Tagihan', 'Lainnya'],
    'Urutan label 4 tab adalah Home, Kartu, Tagihan, Lainnya'
  );
  assert.strictEqual(tabs[0].getAttribute('data-mtab'), 'rincian', 'Tab 0 adalah Home (rincian)');
  assert.strictEqual(tabs[1].getAttribute('data-mtab'), 'kas', 'Tab 1 adalah Kartu (kas)');
  assert.strictEqual(tabs[2].getAttribute('data-mtab'), 'jadwal', 'Tab 2 adalah Tagihan (jadwal)');
  assert.strictEqual(tabs[3].id, 'm-btn-more', 'Tab 3 adalah Lainnya (#m-btn-more)');
  assert.strictEqual(tabs[3].getAttribute('aria-label'), 'Lainnya', 'aria-label #m-btn-more adalah Lainnya');
  assert.strictEqual(tabs[0].getAttribute('aria-current'), 'page', 'Tab aktif awal Home memiliki aria-current="page"');
  assert(!tabs[1].hasAttribute('aria-current') && !tabs[2].hasAttribute('aria-current') && !tabs[3].hasAttribute('aria-current'), 'Tab nonaktif tidak memiliki aria-current');

  // Speed-Dial FAB 4 opsi
  const fabWrap = $('m-rk-fab');
  const fabBtn = $('m-yr-btn-center');
  assert(fabWrap && fabBtn, '#m-rk-fab dan pemicu #m-yr-btn-center tersedia');
  click(fabBtn);
  assert(fabWrap.classList.contains('is-open'), 'Klik "+" membuka Speed-Dial FAB');
  const fabOpts = [...fabWrap.querySelectorAll('.fab-opt')].map((b) => b.id);
  assert.deepStrictEqual(
    fabOpts,
    ['m-fab-opt-nfc', 'm-fab-opt-card', 'm-fab-opt-bill', 'm-fab-opt-tx'],
    '4 opsi FAB dari atas ke bawah adalah NFC, Tambah Kartu, Tambah Tagihan, Tambah Transaksi'
  );
  // Aksi Tambah Kartu membuka #m-fs-periode
  click($('m-fab-opt-card'));
  assert($('m-fs-periode').classList.contains('is-open'), 'Opsi Tambah Kartu di FAB membuka #m-fs-periode');
  click($('m-fsp-back'));
  assert(!$('m-fs-periode').classList.contains('is-open'), '#m-fs-periode dapat ditutup kembali');

  // 2. Perilaku klik tiap tab, perpindahan aria-current, serta tanpa ripple
  const switched = [];
  const origSwitch = w.switchMobileTab;
  w.switchMobileTab = function (id) {
    switched.push(id);
    return origSwitch.apply(this, arguments);
  };

  const kasBtn = tabs[1];
  const pdEvt = new w.Event('pointerdown', { bubbles: true });
  pdEvt.button = 0;
  kasBtn.dispatchEvent(pdEvt);
  assert(!kasBtn.querySelector('.rk-ripple-clip'), 'Menekan tab .bn-btn tidak memicu elemen .rk-ripple-clip');

  click(kasBtn);
  assert.strictEqual(switched[switched.length - 1], 'kas', 'Klik tab Kartu memanggil switchMobileTab("kas")');
  assert($('m-tab-kas').classList.contains('active'), 'Panel #m-tab-kas aktif');
  assert.strictEqual(kasBtn.getAttribute('aria-current'), 'page', 'aria-current pindah ke tab Kartu');
  assert(!tabs[0].hasAttribute('aria-current'), 'aria-current lepas dari Home');

  click(tabs[2]);
  assert.strictEqual(switched[switched.length - 1], 'jadwal', 'Klik tab Tagihan memanggil switchMobileTab("jadwal")');
  assert($('m-tab-jadwal').classList.contains('active'), 'Panel #m-tab-jadwal aktif');
  assert.strictEqual(tabs[2].getAttribute('aria-current'), 'page', 'aria-current pindah ke tab Tagihan');

  click(tabs[3]);
  assert($('m-sheet-more').classList.contains('open'), 'Klik tombol Lainnya membuka #m-sheet-more');
  click($('m-sheet-more').querySelector('[data-mgo="settings"]'));
  assert.strictEqual(switched[switched.length - 1], 'settings', 'Memilih Pengaturan di Lainnya memanggil switchMobileTab("settings")');
  assert.strictEqual(tabs[3].getAttribute('aria-current'), 'page', 'aria-current pindah ke tombol Lainnya (#m-btn-more)');

  click(tabs[0]);
  assert.strictEqual(switched[switched.length - 1], 'rincian', 'Klik tab Home kembali ke #m-tab-rincian');
  assert.strictEqual(tabs[0].getAttribute('aria-current'), 'page', 'aria-current kembali ke Home');
  w.switchMobileTab = origSwitch;

  // 3. Re-tap Home tetap gulir ke atas & refresh 1x + PTR exclusion
  const fireTouch = (el, type, clientX, clientY) => {
    const ev = new w.Event(type, { bubbles: true, cancelable: true });
    const pt = { clientX, clientY };
    ev.touches = type === 'touchend' || type === 'touchcancel' ? [] : [pt];
    ev.changedTouches = [pt];
    el.dispatchEvent(ev);
    return ev;
  };
  const doPtr = (el, dy) => {
    fireTouch(el, 'touchstart', 150, 200);
    fireTouch(el, 'touchmove', 150, 200 + Math.round(dy * 0.4));
    fireTouch(el, 'touchmove', 150, 200 + dy);
    fireTouch(el, 'touchend', 150, 200 + dy);
  };
  let ptrRenderCount = 0;
  const origRenderMobApp = w.renderMobileApp;
  w.renderMobileApp = function () {
    ptrRenderCount += 1;
    return origRenderMobApp.apply(this, arguments);
  };
  w.sbUser = null;
  w._rkPtrReset();
  const beforePtrNav = ptrRenderCount;
  doPtr(bnav, 150);
  doPtr(fabBtn, 150);
  doPtr(pill, 150);
  assert.strictEqual(ptrRenderCount, beforePtrNav, 'PTR tidak aktif saat disentuh pada .mob-bottom-nav, tombol "+", atau #m-dock-pill');

  let refreshCalls = 0;
  const origRefresh = w.rkMobRefresh;
  w.rkMobRefresh = function () {
    refreshCalls += 1;
    return origRefresh.apply(this, arguments);
  };
  w._rkPtrReset();
  const beforeRetapRincian = ptrRenderCount;
  click(tabs[0]);
  assert.strictEqual(refreshCalls, 1, 'Re-tap Home di posisi aktif memanggil rkMobRefresh tepat 1x');
  assert.strictEqual(ptrRenderCount, beforeRetapRincian + 1, 'Re-tap Home tetap menyegarkan tampilan tepat 1x');
  w.rkMobRefresh = origRefresh;
  w.renderMobileApp = origRenderMobApp;

  // 4. Audit statis CSS, tokens, isolasi Desktop & sw.js
  const cssMob = fs.readFileSync(path.join(ROOT, 'css/mobile.css'), 'utf8');
  const cssV2 = fs.readFileSync(path.join(ROOT, 'css/v2-ui.css'), 'utf8');
  const cssTok = fs.readFileSync(path.join(ROOT, 'css/tokens.css'), 'utf8');
  const cssDesk = fs.readFileSync(path.join(ROOT, 'css/desktop.css'), 'utf8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert((cssMob + '\n' + cssV2).includes('.m-dock-pill') && (cssMob + '\n' + cssV2).includes('#m-rk-fab'), 'css/mobile.css + css/v2-ui.css memuat style capsule dock .m-dock-pill & #m-rk-fab');
  for (const tok of ['--mob-nav-bg', '--mob-nav-icon', '--mob-nav-active', '--mob-nav-border', '--mob-nav-shadow', '--dur-nav-dot', '--ease-nav-jelly']) {
    assert(cssTok.includes(tok), 'css/tokens.css mendefinisikan token ' + tok);
  }
  assert(/--dur-nav-dot:\s*0\.001ms/.test(cssTok), 'css/tokens.css mereduksi --dur-nav-dot pada prefers-reduced-motion');

  for (const sel of ['.mob-bottom-nav', '#m-dock-pill', '#m-dock-slider', '#m-rk-fab']) {
    assert(!cssDesk.includes(sel), 'css/desktop.css tidak memuat selector APK ' + sel);
  }
  w.setShellMode('browser');
  assert(!$('browser-shell').querySelector('.mob-bottom-nav, #m-dock-pill, #m-rk-fab'), '#browser-shell tidak memuat markup bottom navbar APK');

  const swMatch = swSrc.match(/CACHE_NAME\s*=\s*['"]rk-cache-v(\d+)['"]/);
  assert(swMatch && Number(swMatch[1]) >= 37, 'sw.js CACHE_NAME dinaikkan >= rk-cache-v37');

  assert.strictEqual(errs.length, 0, 'Tidak ada runtime error jsdom: ' + errs.join('; '));
  console.log('OK: Semua asersi Tahap 14 Capsule Dock & FAB 4-opsi APK v2 lulus.');
  process.exit(0);
})().catch((e) => {
  console.error('GAGAL tahap14_navbar:', e);
  process.exit(1);
});
