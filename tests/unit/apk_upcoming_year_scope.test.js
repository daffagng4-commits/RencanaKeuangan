/**
 * Uji regresi: Tagihan Terdekat APK harus terkunci pada tahun aktif (+S.year)
 * sehingga tagihan terlambat dari 2026 (mis. BTC 29 Nov) tidak bocor ke tampilan 2027.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

test('Tagihan Terdekat APK terkunci ketat ke tahun aktif (+S.year)', async () => {
  const t = boot();
  await t.ready();
  const { w, $, errs } = t;
  try {
    w.__today = '2026-12-27';
    w.ALL.data[2026] = {
      year: 2026,
      saldo: 1000000,
      startMonth: 10,
      smManual: true,
      items: [
        { id: 'btc26', name: 'BTC', price: 245000, n: 1, unit: 'sekali', start: '2026-11-29', cat: 'Investasi', ch: [] },
      ],
      paid: {},
      skip: {},
      real: {},
      adj: [],
      cards: [{ id: 'c26', bankId: 'tunai', alias: 'Dompet 2026', isCash: true, kind: 'cash', bal: 1000000, active: true }],
    };
    w.ALL.data[2027] = {
      year: 2027,
      saldo: 30485000,
      startMonth: 0,
      smManual: true,
      items: [
        { id: 'btc27', name: 'BTC', price: 300000, n: 1, unit: 'bulan', start: '2027-01-05', cat: 'Investasi', ch: [] },
        { id: 'warp27', name: 'Warp', price: 15000, n: 1, unit: 'bulan', start: '2027-01-07', cat: 'Langganan', ch: [] },
      ],
      paid: {},
      skip: {},
      real: {},
      adj: [],
      cards: [{ id: 'c27', bankId: 'bca', alias: 'BCA 2027', isCash: false, kind: 'debit', bal: 30485000, active: true }],
    };
    w.ALL.year = 2027;
    w.S = w.ALL.data[2027];
    w.save();
    w.setShellMode('mobile-app');
    w.switchYear(2027);
    w.renderAll();

    const box27 = $('m-upcoming-bills');
    assert.ok(box27, '#m-upcoming-bills harus ada');
    const html27 = box27.innerHTML;
    assert.doesNotMatch(html27, /29 Nov/, 'tagihan BTC 29 Nov 2026 tidak boleh muncul di tahun 2027');
    assert.equal(box27.querySelector('[data-mcc-bill*="2026-11-29"]'), null, 'tidak ada baris bill 2026-11-29 di tahun 2027');
    assert.match(html27, /BTC/, 'tagihan BTC 2027 tetap muncul');
    assert.match(html27, /5 Jan/, 'tanggal 5 Jan 2027 muncul');
    assert.match(html27, /Warp/, 'tagihan Warp 2027 muncul');
    assert.match(html27, /7 Jan/, 'tanggal 7 Jan 2027 muncul');

    // Pindah ke tahun 2026: 29 Nov wajib muncul, 5 Jan 2027 tidak boleh bocor
    w.switchYear(2026);
    w.renderAll();
    const html26 = $('m-upcoming-bills').innerHTML;
    assert.match(html26, /29 Nov/, 'tagihan BTC 29 Nov 2026 harus muncul saat tahun 2026 aktif');
    assert.doesNotMatch(html26, /5 Jan/, 'tagihan 5 Jan 2027 tidak boleh muncul di tahun 2026');
    assert.equal($('m-upcoming-bills').querySelector('[data-mcc-bill*="2027-01-05"]'), null, 'tidak ada baris bill 2027 di tahun 2026');

    assert.equal(errs.length, 0, 'tidak boleh ada error runtime: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
