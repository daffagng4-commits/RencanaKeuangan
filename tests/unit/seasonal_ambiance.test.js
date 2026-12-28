'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

const ALL_IDS = ['new-year', 'imlek', 'ramadan', 'idul-fitri', 'waisak', 'idul-adha', 'kemerdekaan', 'natal'];

function d(iso) {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day, 12, 0, 0);
}

test('1. Kalender offline 2025-2035, batas H-/H+, prioritas Ramadan & fallback Intl >2035', () => {
  const seasonal = require('../../js/core/seasonal.js');
  const resolve = seasonal.rkResolveSeasonalTheme;
  assert.equal(typeof resolve, 'function');

  // Tahun Baru: 31 Des - 3 Jan
  assert.equal(resolve(d('2026-12-30')), null);
  assert.equal(resolve(d('2026-12-31')), 'new-year');
  assert.equal(resolve(d('2027-01-01')), 'new-year');
  assert.equal(resolve(d('2027-01-03')), 'new-year');
  assert.equal(resolve(d('2027-01-04')), null);

  // Imlek 2026 (17 Feb): H-3..H+2 mengungguli Ramadan (mulai 19 Feb)
  assert.equal(resolve(d('2026-02-13')), null);
  assert.equal(resolve(d('2026-02-14')), 'imlek');
  assert.equal(resolve(d('2026-02-17')), 'imlek');
  assert.equal(resolve(d('2026-02-19')), 'imlek');

  // Ramadan 2026: 20 Feb .. H-3 Idul Fitri (18 Mar)
  assert.equal(resolve(d('2026-02-20')), 'ramadan');
  assert.equal(resolve(d('2026-03-18')), 'ramadan');

  // Idul Fitri 2026 (21 Mar): H-2..H+5 mengungguli Ramadan
  assert.equal(resolve(d('2026-03-19')), 'idul-fitri');
  assert.equal(resolve(d('2026-03-21')), 'idul-fitri');
  assert.equal(resolve(d('2026-03-26')), 'idul-fitri');
  assert.equal(resolve(d('2026-03-27')), null);

  // Idul Adha 2026 (27 Mei): H-2..H+2
  assert.equal(resolve(d('2026-05-24')), null);
  assert.equal(resolve(d('2026-05-25')), 'idul-adha');
  assert.equal(resolve(d('2026-05-27')), 'idul-adha');
  assert.equal(resolve(d('2026-05-29')), 'idul-adha');

  // Waisak 2026 (31 Mei) & 2025 (12 Mei)
  assert.equal(resolve(d('2026-05-30')), 'waisak');
  assert.equal(resolve(d('2026-05-31')), 'waisak');
  assert.equal(resolve(d('2026-06-01')), 'waisak');
  assert.equal(resolve(d('2026-06-02')), null);
  assert.equal(resolve(d('2025-05-10')), 'waisak');

  // HUT RI: 14 Agu - 18 Agu
  assert.equal(resolve(d('2026-08-13')), null);
  assert.equal(resolve(d('2026-08-14')), 'kemerdekaan');
  assert.equal(resolve(d('2026-08-17')), 'kemerdekaan');
  assert.equal(resolve(d('2026-08-18')), 'kemerdekaan');
  assert.equal(resolve(d('2026-08-19')), null);

  // Natal: 20 Des - 26 Des
  assert.equal(resolve(d('2026-12-19')), null);
  assert.equal(resolve(d('2026-12-20')), 'natal');
  assert.equal(resolve(d('2026-12-25')), 'natal');
  assert.equal(resolve(d('2026-12-26')), 'natal');
  assert.equal(resolve(d('2026-12-27')), null);

  // Tanggal normal di luar hari raya
  assert.equal(resolve(d('2026-07-10')), null);

  // Lintas tahun 2033 (Idul Fitri ganda) & fallback Intl 2036
  assert.equal(resolve(d('2033-01-03')), 'idul-fitri');
  assert.equal(resolve(d('2033-12-23')), 'idul-fitri');
  assert.equal(resolve(d('2036-01-28')), 'imlek');
  assert.equal(resolve(d('2036-11-19')), 'idul-fitri');
  assert.equal(resolve(d('2036-08-17')), 'kemerdekaan');
  assert.equal(resolve(d('2036-12-25')), 'natal');
});

test('2. Kontrak rkBuildSeasonalLayerHtml: APK lengkap vs Desktop tanpa ornamen SVG besar', () => {
  const seasonal = require('../../js/core/seasonal.js');
  const build = seasonal.rkBuildSeasonalLayerHtml;
  assert.equal(typeof build, 'function');

  for (const id of ALL_IDS) {
    const apkHtml = build(id, { surface: 'apk' });
    assert.ok(apkHtml.includes('rk-s-tint'), `${id} apk wajib memuat .rk-s-tint`);
    assert.ok(apkHtml.includes('rk-s-ornament'), `${id} apk wajib memuat .rk-s-ornament`);
    assert.ok(apkHtml.includes('rk-s-particles'), `${id} apk wajib memuat .rk-s-particles`);

    const deskHtml = build(id, { surface: 'desktop' });
    assert.ok(deskHtml.includes('rk-s-tint'), `${id} desktop wajib memuat .rk-s-tint`);
    assert.ok(deskHtml.includes('rk-s-particles'), `${id} desktop wajib memuat .rk-s-particles`);
    assert.ok(!deskHtml.includes('rk-s-ornament'), `${id} desktop dilarang memuat .rk-s-ornament`);
  }
  assert.equal(build('tidak-ada', { surface: 'apk' }), '');
});

test('3. Toggle On/Off rk_seasonal_enabled_v1 sinkron APK & Desktop, isolasi S.year & 0 drift ALL.rev/S.saldo', async () => {
  const t = boot();
  await t.ready();
  const { w } = t;
  try {
    assert.equal(typeof w.rkResolveSeasonalTheme, 'function');
    assert.equal(typeof w.rkSetSeasonalPreview, 'function');
    w.switchYear(2027);
    assert.equal(w.rkResolveSeasonalTheme(d('2026-12-25')), 'natal', 'S.year=2027 tidak boleh mengubah resolusi tanggal nyata');

    w.localStorage.setItem('rk_seasonal_enabled_v1', '1');
    if (typeof w.setShellMode === 'function') w.setShellMode('mobile-app');
    w.rkSetSeasonalPreview('natal');

    const apkLayer = w.document.querySelector('#mobile-app-shell .wallet-hero .rk-seasonal-layer.theme-natal');
    const deskLayer = w.document.querySelector('#browser-shell .p7-hero-card .rk-seasonal-layer.theme-natal');
    assert.ok(apkLayer, 'Layer seasonal APK harus ter-mount');
    assert.ok(apkLayer.querySelector('.rk-s-ornament'), 'APK harus memuat ornamen SVG');
    assert.ok(apkLayer.querySelector('.rk-s-particles'), 'APK harus memuat partikel');
    assert.ok(deskLayer, 'Layer seasonal Desktop harus ter-mount');
    assert.ok(!deskLayer.querySelector('.rk-s-ornament'), 'Desktop tidak boleh memuat ornamen SVG besar');
    assert.ok(deskLayer.querySelector('.rk-s-particles'), 'Desktop harus memuat partikel tipis');

    const revBefore = w.ALL.rev;
    const saldoBefore = w.S.saldo;

    const apkToggle = w.document.querySelector('#m-tab-settings #m-set-seasonal-toggle');
    const apkCard = w.document.querySelector('#m-tab-settings #m-card-settings-seasonal');
    const apkSub = w.document.querySelector('#m-tab-settings #m-set-seasonal-sub');
    const deskToggle = w.document.querySelector('#alat-seasonal-toggle');
    assert.equal(w.document.querySelector('#m-menu-seasonal'), null, '#m-menu-seasonal harus dihapus dari sheet Lainnya');
    assert.ok(apkCard, '#m-card-settings-seasonal harus ada di #m-tab-settings');
    assert.ok(apkToggle, '#m-set-seasonal-toggle harus ada di #m-tab-settings');
    assert.ok(apkSub && /aktif/i.test(apkSub.textContent), 'Subteks default ON harus menyebut aktif');
    assert.equal(apkCard.classList.contains('is-off'), false, 'Default ON tanpa class .is-off');
    assert.ok(deskToggle, '#alat-seasonal-toggle harus ada');
    assert.ok(/Animasi Hari Raya/i.test(deskToggle.textContent), 'Label Desktop harus Animasi Hari Raya');

    apkToggle.click();
    assert.equal(w.localStorage.getItem('rk_seasonal_enabled_v1'), '0');
    assert.equal(apkCard.classList.contains('is-off'), true, 'Wadah wajib mendapat .is-off saat OFF');
    assert.ok(apkSub && /nonaktif/i.test(apkSub.textContent), 'Subteks OFF harus menyebut Nonaktif');
    assert.equal(w.document.querySelector('#alat-seasonal-lbl').textContent.trim(), 'Mati');
    assert.equal(apkToggle.getAttribute('aria-checked'), 'false');
    assert.equal(deskToggle.getAttribute('aria-checked'), 'false');
    assert.equal(w.document.querySelectorAll('.rk-seasonal-layer').length, 0);

    deskToggle.click();
    assert.equal(w.localStorage.getItem('rk_seasonal_enabled_v1'), '1');
    assert.equal(apkCard.classList.contains('is-off'), false, 'Wadah wajib melepas .is-off saat ON');
    assert.ok(apkSub && /aktif/i.test(apkSub.textContent), 'Subteks ON harus menyebut aktif');
    assert.equal(w.document.querySelector('#alat-seasonal-lbl').textContent.trim(), 'Aktif');
    assert.equal(apkToggle.getAttribute('aria-checked'), 'true');
    assert.equal(deskToggle.getAttribute('aria-checked'), 'true');
    assert.ok(w.document.querySelector('#mobile-app-shell .wallet-hero .rk-seasonal-layer.theme-natal'));
    assert.ok(w.document.querySelector('#browser-shell .p7-hero-card .rk-seasonal-layer.theme-natal'));

    assert.equal(w.ALL.rev, revBefore, 'Toggle nuansa tidak boleh menaikkan ALL.rev');
    assert.equal(w.S.saldo, saldoBefore, 'Toggle nuansa tidak boleh mengubah S.saldo');
  } finally {
    w.close();
  }
});

test('4. Saldo akhir (inc tagihan) <= 0 mendapat class .is-end-danger di APK & Desktop, > 0 tidak', async () => {
  const t = boot();
  await t.ready();
  const { w } = t;
  try {
    w.__today = '2026-12-28';
    Object.keys(w.ALL.data).forEach((k) => { if (+k !== 2026) w.ALL.data[k].items = []; });
    w.switchYear(2026);
    w.S.startMonth = 11;
    w.S.smManual = true;
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    const P = w.kasLinked();

    // Skenario 1: endBal < 0
    w.S.saldo = 0;
    w.S.cards = [];
    if (P) P.tx = [];
    w.S.items = [{ id: 'b1', name: 'Listrik', price: 100000, start: '2026-12-29', cycle: 'once', cat: 'Tagihan rutin' }];
    if (typeof w.setShellMode === 'function') w.setShellMode('mobile-app');
    w.save();
    w.syncUI();
    assert.equal(w.document.querySelector('#m-metric-end').classList.contains('is-end-danger'), true, 'APK endBal < 0 wajib .is-end-danger');
    assert.equal(w.document.querySelector('#metric-end-bal').classList.contains('is-end-danger'), true, 'Desktop endBal < 0 wajib .is-end-danger');

    // Skenario 2: endBal === 0
    w.S.items = [];
    w.S.saldo = 0;
    w.S.cards = [{ id: 'dompet-utama', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Utama', last4: '', bal: 0, active: true }];
    if (P) P.tx = [];
    w.save();
    w.syncUI();
    assert.equal(w.document.querySelector('#m-metric-end').classList.contains('is-end-danger'), true, 'APK endBal === 0 wajib .is-end-danger');
    assert.equal(w.document.querySelector('#metric-end-bal').classList.contains('is-end-danger'), true, 'Desktop endBal === 0 wajib .is-end-danger');

    // Skenario 3: endBal > 0
    w.S.cards = [{ id: 'dompet-utama', bankId: 'tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet Utama', last4: '', bal: 500000, active: true }];
    w.save();
    w.syncUI();
    assert.equal(w.document.querySelector('#m-metric-end').classList.contains('is-end-danger'), false, 'APK endBal > 0 tidak boleh .is-end-danger');
    assert.equal(w.document.querySelector('#metric-end-bal').classList.contains('is-end-danger'), false, 'Desktop endBal > 0 tidak boleh .is-end-danger');
  } finally {
    w.close();
  }
});

test('5. Input Nama Tagihan APK memiliki placeholder tepat "Nama Tagihan" & spellcheck false', async () => {
  const t = boot();
  await t.ready();
  const { w } = t;
  try {
    if (typeof w.setShellMode === 'function') w.setShellMode('mobile-app');
    if (typeof w.syncUI === 'function') w.syncUI();
    const fab = w.document.querySelector('#m-rk-fab');
    if (fab) fab.click();
    const optBill = w.document.querySelector('#m-fab-opt-bill');
    if (optBill) optBill.click();
    const inp = w.document.querySelector('#mobile-app-shell #m-item-name');
    assert.ok(inp, '#m-item-name harus ada');
    assert.equal(inp.getAttribute('placeholder'), 'Nama Tagihan');
    assert.equal(inp.getAttribute('spellcheck'), 'false');
  } finally {
    w.close();
  }
});
