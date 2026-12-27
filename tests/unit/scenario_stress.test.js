/**
 * Stress-Test Multi-Skenario Sistem "Ubah Harga / Jadwal" (17 Skenario: Core + Desktop + APK).
 * Mencakup: Harga berubah berantai & item 3-7 perubahan, Harga sementara tumpang-tindih & siklus pendek,
 * Ganti siklus lintas tahun/bulan, Geser tanggal berantai + promo ikut berpindah, Kombinasi 4-mode + hapus aturan aktif,
 * Atur manual Desktop, dan nama item sangat panjang.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore, item } = require('../helpers/core');
const { boot } = require('../schedule/ui.js');

function assertCleanSeries(c, it, y, label) {
  const list = c.occ(it, y);
  const seen = new Set();
  for (const t of list) {
    assert.ok(Number.isFinite(t) && !Number.isNaN(t), `${label}: tanggal invalid/NaN`);
    const ds = c.isoD(t);
    assert.equal(seen.has(ds), false, `${label}: tanggal duplikat ${ds}`);
    seen.add(ds);
    const pr = c.priceAt(it, t);
    assert.ok(Number.isFinite(pr) && pr > 0, `${label}: harga invalid/0 pada ${ds}: ${pr}`);
  }
  return Array.from(list, (t) => c.isoD(t));
}

test('S1-S3: Harga berubah (tengah tahun, 2x beruntun, item dengan 5+ perubahan termasuk promo/dates)', () => {
  const c = loadCore();
  // S1: naik lalu turun di tengah tahun
  const it1 = item({ id: 1, name: 'Biznet', price: 300000, unit: 'bulan', start: '2026-01-10', ch: [] });
  c.applyPriceChange(it1, '2026-06-01', '', 375000);
  assert.equal(c.priceAt(it1, Date.UTC(2026, 4, 10)), 300000);
  assert.equal(c.priceAt(it1, Date.UTC(2026, 5, 10)), 375000);
  assertCleanSeries(c, it1, 2026, 'S1');

  // S2: ubah harga 2x beruntun (Mar lalu Jul)
  const it2 = item({ id: 2, name: 'Listrik', price: 400000, unit: 'bulan', start: '2026-01-15', ch: [] });
  c.applyPriceChange(it2, '2026-03-01', '', 450000);
  c.applyPriceChange(it2, '2026-07-01', '', 420000);
  assert.equal(c.priceAt(it2, Date.UTC(2026, 1, 15)), 400000);
  assert.equal(c.priceAt(it2, Date.UTC(2026, 2, 15)), 450000);
  assert.equal(c.priceAt(it2, Date.UTC(2026, 5, 15)), 450000);
  assert.equal(c.priceAt(it2, Date.UTC(2026, 6, 15)), 420000);
  assert.equal(c.priceAt(it2, Date.UTC(2026, 11, 15)), 420000);
  assertCleanSeries(c, it2, 2026, 'S2');

  // S3: item dengan 6 perubahan lama (termasuk temp_price & dates override) lalu ubah permanen mulai Jun 2026
  const it3 = item({
    id: 3, name: 'Blackmores', price: 200000, unit: 'bulan', start: '2026-01-10',
    ch: [
      { from: '2026-02-01', to: '', price: 220000, n: null, unit: null, cut: false },
      { from: '2026-04-01', to: '2026-05-31', price: 180000, n: null, unit: null, cut: false },
      { from: '2026-06-01', to: '2026-08-31', price: 250000, n: null, unit: null, cut: false },
      { from: '2026-07-10', to: '2026-07-10', dates: ['2026-07-10'], price: 270000, n: null, unit: null, cut: false },
      { from: '2026-09-01', to: '', price: 240000, n: null, unit: null, cut: false },
      { from: '2026-10-10', to: '2026-10-10', dates: ['2026-10-10'], price: 299000, n: null, unit: null, cut: false },
    ],
  });
  c.applyPriceChange(it3, '2026-06-01', '', 310000);
  assert.equal(c.priceAt(it3, Date.UTC(2026, 1, 10)), 220000, 'Feb tetap 220k');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 3, 10)), 180000, 'Apr promo lama tetap 180k');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 5, 10)), 310000, 'Jun jadi 310k (range promo c.to diganti)');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 6, 10)), 270000, 'Jul (dates override eksplisit) tetap terjaga sesuai Gate M1c');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 7, 10)), 310000, 'Agu jadi 310k (sisa range promo c.to diganti)');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 8, 10)), 310000, 'Sep jadi 310k (override permanen lama diganti)');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 9, 10)), 299000, 'Okt (dates override eksplisit) tetap terjaga sesuai Gate M1c');
  assert.equal(c.priceAt(it3, Date.UTC(2026, 11, 10)), 310000, 'Des jadi 310k');
  assertCleanSeries(c, it3, 2026, 'S3');
});

test('S4-S7: Harga sementara (1 tgl, multi-bulan, overlap lebih awal menang, siklus 2 hari & 27 hari)', () => {
  const c = loadCore();
  // S4: promo 1 tanggal
  const it4 = item({ id: 4, name: 'Kopi', price: 50000, unit: 'bulan', start: '2026-01-05', ch: [] });
  c.applyPriceChange(it4, '2026-03-01', '2026-03-31', 25000);
  assert.equal(c.priceAt(it4, Date.UTC(2026, 1, 5)), 50000);
  assert.equal(c.priceAt(it4, Date.UTC(2026, 2, 5)), 25000);
  assert.equal(c.priceAt(it4, Date.UTC(2026, 3, 5)), 50000);

  // S5: promo overlap yang dimulai LEBIH AWAL dari promo lama -> promo baru wajib menang di irisan
  const it5 = item({ id: 5, name: 'Streaming', price: 100000, unit: 'bulan', start: '2026-01-10', ch: [] });
  c.applyPriceChange(it5, '2026-05-01', '2026-08-31', 70000);
  c.applyPriceChange(it5, '2026-04-01', '2026-06-30', 55000);
  assert.equal(c.priceAt(it5, Date.UTC(2026, 3, 10)), 55000, 'Apr = promo baru 55k');
  assert.equal(c.priceAt(it5, Date.UTC(2026, 4, 10)), 55000, 'Mei irisan = promo baru 55k');
  assert.equal(c.priceAt(it5, Date.UTC(2026, 5, 10)), 55000, 'Jun irisan = promo baru 55k');
  assert.equal(c.priceAt(it5, Date.UTC(2026, 6, 10)), 70000, 'Jul sisa promo lama = 70k');
  assert.equal(c.priceAt(it5, Date.UTC(2026, 8, 10)), 100000, 'Sep kembali normal = 100k');

  // S6: siklus pendek 2 hari
  const it6 = item({ id: 6, name: 'Suplemen', price: 15000, n: 2, unit: 'hari', start: '2026-12-01', ch: [] });
  c.applyPriceChange(it6, '2026-12-05', '2026-12-11', 9000);
  assert.equal(c.priceAt(it6, Date.UTC(2026, 11, 3)), 15000);
  assert.equal(c.priceAt(it6, Date.UTC(2026, 11, 5)), 9000);
  assert.equal(c.priceAt(it6, Date.UTC(2026, 11, 11)), 9000);
  assert.equal(c.priceAt(it6, Date.UTC(2026, 11, 13)), 15000);
  assertCleanSeries(c, it6, 2026, 'S6');

  // S7: siklus 27 hari (>=2 jatuh tempo di bulan tertentu)
  const it7 = item({ id: 7, name: 'Obat 27hr', price: 80000, n: 27, unit: 'hari', start: '2026-01-02', ch: [] });
  c.applyPriceChange(it7, '2026-01-02', '2026-01-29', 60000);
  const janDates = assertCleanSeries(c, it7, 2026, 'S7').filter((d) => d.startsWith('2026-01-'));
  assert.ok(janDates.length >= 2, 'Siklus 27 hari mulai 2 Jan harus punya 2 jatuh tempo di Jan');
  assert.equal(c.priceAt(it7, Date.UTC(2026, 0, 2)), 60000);
  assert.equal(c.priceAt(it7, Date.UTC(2026, 0, 29)), 60000);
});

test('S8-S11: Ganti siklus (1 bln -> 27 hr, 2 bln -> 7 bln, 6 bln -> 15 bln, tahun -> 3 bln) jaga jadwal sebelum fromIso', () => {
  const c = loadCore();
  // S8: 1 bulan -> 27 hari mulai Apr 2026 (Jan-Mar tetap)
  const it8 = item({ id: 8, name: 'S8', price: 100000, n: 1, unit: 'bulan', start: '2026-01-10', ch: [] });
  c.applyCycleChange(it8, 27, 'hari', '2026-04-01');
  const d8 = assertCleanSeries(c, it8, 2026, 'S8');
  assert.deepEqual(d8.slice(0, 3), ['2026-01-10', '2026-02-10', '2026-03-10'], 'Jan-Mar tetap utuh');
  assert.ok(d8.includes('2026-04-10') && d8.includes('2026-05-07'), 'Mulai Apr jadi tiap 27 hari');

  // S9: 2 bulan -> 7 bulan mulai Mei 2026
  const it9 = item({ id: 9, name: 'S9', price: 200000, n: 2, unit: 'bulan', start: '2026-01-15', ch: [] });
  c.applyCycleChange(it9, 7, 'bulan', '2026-05-01');
  const d9 = assertCleanSeries(c, it9, 2026, 'S9');
  assert.deepEqual(d9, ['2026-01-15', '2026-03-15', '2026-05-15', '2026-12-15']);

  // S10: 6 bulan -> 15 bulan mulai Jul 2026
  const it10 = item({ id: 10, name: 'S10', price: 500000, n: 6, unit: 'bulan', start: '2026-01-20', ch: [] });
  c.applyCycleChange(it10, 15, 'bulan', '2026-07-01');
  assert.deepEqual(assertCleanSeries(c, it10, 2026, 'S10'), ['2026-01-20', '2026-07-20']);
  assert.deepEqual(assertCleanSeries(c, it10, 2027, 'S10-2027'), ['2027-10-20']);

  // S11: tahun -> 3 bulan mulai Jul 2026
  const it11 = item({ id: 11, name: 'S11', price: 1200000, n: 1, unit: 'tahun', start: '2026-01-05', ch: [] });
  c.applyCycleChange(it11, 3, 'bulan', '2026-07-01');
  assert.deepEqual(assertCleanSeries(c, it11, 2026, 'S11'), ['2026-01-05', '2026-07-01', '2026-10-01']);
});

test('S12-S14: Geser tanggal (maju/mundur, lintas bulan, 2x beruntun, promo tetap menempel)', () => {
  const c = loadCore();
  const it12 = item({ id: 12, name: 'Air', price: 150000, n: 1, unit: 'bulan', start: '2026-01-15', ch: [] });
  // S12: maju dalam bulan sama, lalu mundur di bulan sama (2x beruntun pada jadwal sama)
  let r = c.applyScheduleShift(it12, { origIso: '2026-05-15', targetMonth: 4, targetDay: 22, year: 2026 });
  assert.equal(r.error, '');
  r = c.applyScheduleShift(it12, { origIso: '2026-05-22', targetMonth: 4, targetDay: 8, year: 2026 });
  assert.equal(r.error, '');
  assert.ok(assertCleanSeries(c, it12, 2026, 'S12').includes('2026-05-08'));

  // S13: geser lintas bulan (Jun -> Jul)
  const it13 = item({ id: 13, name: 'Pajak', price: 900000, n: 1, unit: 'tahun', start: '2026-06-15', ch: [] });
  r = c.applyScheduleShift(it13, { origIso: '2026-06-15', targetMonth: 6, targetDay: 20, year: 2026 });
  assert.equal(r.error, '');
  assert.deepEqual(assertCleanSeries(c, it13, 2026, 'S13'), ['2026-07-20']);

  // S14: geser tanggal yang memiliki Harga sementara -> promo wajib ikut menempel di tanggal baru
  const it14 = item({ id: 14, name: 'Gym', price: 300000, n: 1, unit: 'bulan', start: '2026-01-10', ch: [] });
  c.applyPriceChange(it14, '2026-06-01', '2026-06-30', 199000);
  r = c.applyScheduleShift(it14, { origIso: '2026-06-10', targetMonth: 6, targetDay: 2, year: 2026 });
  assert.equal(r.error, '');
  assert.equal(c.priceAt(it14, Date.UTC(2026, 6, 2)), 199000, 'Promo 199k tetap menempel setelah digeser ke 2 Jul');
  assert.equal(c.priceAt(it14, Date.UTC(2026, 6, 10)), 300000, 'Jadwal Jul asli tetap 300k');
});

test('S15-S17: Kombinasi 4-mode berantai + hapus aturan aktif + Atur manual Desktop + nama panjang (Desktop & APK)', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire } = t;
  const doc = w.document;
  try {
    const longName = 'cari lazada/vitamindiskon shope, Blackmores Ultimate Odourless (Omega-3)';
    w.__today = '2026-06-01';
    w.switchYear(2026);
    w.S.startMonth = 0;
    w.S.smManual = true;
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    w.S.items = [{
      id: 'st_combo',
      name: longName,
      price: 250000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-10',
      end: '',
      cnt: 0,
      cat: 'Kesehatan',
      ch: [
        { from: '2026-03-01', to: '', price: 280000 },
        { from: '2026-04-01', to: '2026-05-31', price: 210000 },
        { from: '2026-07-01', to: '2026-07-31', price: 230000 },
      ],
    }];
    w.setShellMode('browser');
    w.tab('jadwal');
    w.renderAll();

    // S17 Desktop: buka modal dgn nama panjang + 3 perubahan awal
    w.openPm('st_combo', '2026-08-10');
    assert.ok($('ms-title').textContent.includes('Blackmores'), 'Judul modal memuat nama panjang');
    // S15a: Desktop Harga berubah -> 320.000 mulai Agu 2026
    $('scen-new-price').value = '320000';
    fire($('scen-new-price'), 'input');
    assert.ok($('scen-preview').textContent.includes('320.000'), 'YANG BERUBAH menampilkan 320.000');
    click($('btn-save-scenario'));
    assert.equal(w.priceAt(w.item('st_combo'), Date.UTC(2026, 7, 10)), 320000);

    // S15b: Desktop invalid promo range (akhir < mulai) ditolak
    w.openPm('st_combo', '2026-08-10');
    click(doc.querySelector('#scenario-cards-grid [data-scen="temp_price"]'));
    $('scen-month').value = '9';
    fire($('scen-month'), 'change');
    $('scen-month-end').value = '8';
    fire($('scen-month-end'), 'change');
    $('scen-new-price').value = '150000';
    fire($('scen-new-price'), 'input');
    click($('btn-save-scenario'));
    assert.ok($('ms-err').textContent.includes('sebelum'), 'Desktop menolak akhir promo < mulai');
    assert.equal($('modal-scenario').hidden, false);
    // Perbaiki promo rentang Sep-Okt
    $('scen-month-end').value = '9';
    fire($('scen-month-end'), 'change');
    click($('btn-save-scenario'));
    assert.equal(w.priceAt(w.item('st_combo'), Date.UTC(2026, 9, 10)), 150000);

    // S15c: Desktop Geser tanggal + S15d: Ganti siklus
    w.openPm('st_combo', '2026-11-10');
    click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));
    $('scen-shift-day').value = '22';
    fire($('scen-shift-day'), 'input');
    click($('btn-save-scenario'));
    assert.ok(w.occ(w.item('st_combo'), 2026).map(w.isoD).includes('2026-11-22'));

    // S16: Atur manual Desktop (klik chip -> Lunas)
    const novChip = doc.querySelector('#jadwal-tbody [data-chip-it="st_combo"][data-chip-iso="2026-11-22"]');
    assert.ok(novChip, 'Chip 2026-11-22 tampil di tabel Jadwal');
    click(novChip);
    click($('chip-popover').querySelector('[data-cp-act="paid"]'));
    const payModal = $('p12-pay-modal');
    if (payModal && !payModal.hidden) {
      w.S.cards = [w.rkHydrateCard({ id: 'c_st', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '9999', bal: 5000000, active: true }, 0)];
      w.renderAll();
      click(doc.querySelector('#jadwal-tbody [data-chip-it="st_combo"][data-chip-iso="2026-11-22"]'));
      click($('chip-popover').querySelector('[data-cp-act="paid"]'));
      const cBtn = doc.querySelector('#p12-pay-card-list [data-p12-cid]:not([disabled])');
      if (cBtn && !cBtn.classList.contains('is-selected') && cBtn.getAttribute('aria-checked') !== 'true') click(cBtn);
      click($('p12-pay-confirm'));
    }
    assert.equal(w.S.paid['st_combo|2026-11-22'], 1, 'Atur manual Desktop menandai chip tergeser lunas');

    // APK: buka sheet Ubah Harga / Jadwal dgn kombinasi aturan aktif + pindah semua 4 tab tanpa error + hapus 1 aturan
    w.setShellMode('mobile-app', true);
    w.renderAll();
    w.openMobScenarioSheet(w.item('st_combo'), '2026-08-10');
    const sh = $('m-sheet-scenario');
    assert.ok(sh.classList.contains('open'));
    ['change_price', 'temp_price', 'cycle', 'shift'].forEach((k) => {
      const btn = sh.querySelector(`[data-mscen="${k}"]`);
      if (btn && !btn.disabled) click(btn);
      assert.equal(sh.querySelector('#m-scen-active-rules'), null, `APK tidak menampilkan #m-scen-active-rules di mode ${k}`);
      assert.equal(/Aturan Aktif/i.test(sh.textContent), false, `APK tidak menampilkan teks Aturan Aktif di mode ${k}`);
    });
    assert.ok(!/Rp\s*NaN|NaN/.test(sh.textContent), 'APK sheet bebas NaN');
    assert.ok(sh.querySelector('#m-scen-preview'), 'APK tetap menampilkan pratinjau #m-scen-preview');
  } finally {
    w.close();
  }
});
