const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, errs } = t;

  // === Kasus 1: Reproduksi kasus user (today = 2026-12-01, smEff = 11 / Des) ===
  // Ada tagihan Nov yg sudah paid (kasDerived = 3.105.000) yang sebelumnya membuat calc().end meleset +3.105.000!
  // Saldo awal rencana = 7.355.725, bayar Nov lunas (1.500.000 + 1.605.000 = 3.105.000),
  // bayar 1 tagihan Des lunas (150.000) -> saldo realtime = 4.100.725.
  // Sisa tagihan Des belum lunas = 4.235.000 (total Des = 4.385.000) -> 31 Des = -134.275.
  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.startMonth = 11; // Desember
  w.S.saldo = 7355725;
  w.S.adj = [];
  w.S.items = [
    { id: 'n1', name: 'Sewa Nov', price: 1500000, n: 1, unit: 'sekali', start: '2026-11-10', cat: 'Tagihan rutin', ch: [] },
    { id: 'n2', name: 'Cicilan Nov', price: 1605000, n: 1, unit: 'sekali', start: '2026-11-20', cat: 'Tagihan rutin', ch: [] },
    { id: 'd1', name: 'Internet Des', price: 150000, n: 1, unit: 'sekali', start: '2026-12-01', cat: 'Tagihan rutin', ch: [] },
    { id: 'd2', name: 'Tagihan 5 Des', price: 600000, n: 1, unit: 'sekali', start: '2026-12-05', cat: 'Investasi', ch: [] },
    { id: 'd3', name: 'Tagihan 12 Des', price: 250000, n: 1, unit: 'sekali', start: '2026-12-12', cat: 'Hiburan', ch: [] },
    { id: 'd4', name: 'Tagihan 15 Des', price: 3385000, n: 1, unit: 'sekali', start: '2026-12-15', cat: 'Tagihan rutin', ch: [] },
  ];
  w.S.paid = {
    'n1|2026-11-10': 1,
    'n2|2026-11-20': 1,
    'd1|2026-12-01': 1,
  };
  w.S.skip = {};
  const P = w.kasLinked();
  P.tx = [];
  w.sbUser = null;
  w.renderAll();

  // Pastikan saldo realtime benar 4.100.725 dan grafik 31 Des = -134.275
  const pts = w.brBuildCashflowPoints('y');
  const lastPt = pts[pts.length - 1];
  assert.strictEqual(w.kasBal(P).bal, 4100725, 'Saldo realtime harus Rp 4.100.725');
  assert.strictEqual(lastPt.val, -134275, 'Titik akhir grafik 31 Des harus -134.275');

  // Desktop: kotak kecil & jatah harian sinkron dengan 31 Des
  w.setShellMode('browser');
  assert.strictEqual($('metric-end-lbl').textContent.trim(), 'Sisa saldo akhir Des 2026 (inc jadwal tagihan)');
  assert.strictEqual($('metric-end-bal').textContent.trim(), 'Rp -134.275', 'Desktop #metric-end-bal harus persis sama dengan grafik 31 Des');
  assert(/crimson/.test($('metric-end-bal').style.color), 'Desktop #metric-end-bal harus merah saat negatif');
  assert.strictEqual($('metric-daily-lbl').textContent.trim(), 'Jatah jajan harian (s/d 31 Des 2026)');
  assert.strictEqual($('metric-daily-val').textContent.trim(), 'Tidak ada', 'Saat saldo akhir tahun minus, tidak ada jatah jajan harian (Desktop)');
  assert(/crimson/.test($('metric-daily-val').style.color), 'Desktop #metric-daily-val harus merah saat Tidak ada');

  // APK: kotak kecil & jatah harian sinkron dengan 31 Des
  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  assert.strictEqual($('m-metric-end-lbl').textContent.trim(), 'Sisa saldo akhir Des 2026 (inc jadwal tagihan)');
  assert.strictEqual($('m-metric-end').textContent.trim(), 'Rp -134.275', 'APK #m-metric-end harus persis sama dengan grafik 31 Des');
  assert(/crimson/.test($('m-metric-end').style.color), 'APK #m-metric-end harus merah saat negatif');
  assert.strictEqual($('m-metric-jatah-lbl').textContent.trim(), 'Jatah jajan harian (s/d 31 Des 2026)');
  assert.strictEqual($('m-metric-jatah').textContent.trim(), 'Tidak ada', 'Saat saldo akhir tahun minus, tidak ada jatah jajan harian (APK)');
  assert(/crimson/.test($('m-metric-jatah').style.color), 'APK #m-metric-jatah harus merah saat Tidak ada');

  // === Kasus 2: Saldo akhir tahun positif -> acuan tetap 31 Des 2026 ===
  // Saldo realtime 3.100.000 pada 1 Des 2026 tanpa tagihan sisa (31 hari -> 100.000 / hr)
  w.S.saldo = 6205000;
  w.S.items = [
    { id: 'n1', name: 'Sewa Nov', price: 3105000, n: 1, unit: 'sekali', start: '2026-11-10', cat: 'Tagihan rutin', ch: [] },
  ];
  w.S.paid = { 'n1|2026-11-10': 1 };
  w.renderAll();

  const ptsPos = w.brBuildCashflowPoints('y');
  const endPos = ptsPos[ptsPos.length - 1].val;
  assert.strictEqual(endPos, 3100000, 'Titik akhir grafik 31 Des positif = 3.100.000');

  w.setShellMode('browser');
  assert.strictEqual($('metric-end-bal').textContent.trim(), 'Rp 3.100.000', 'Desktop #metric-end-bal positif cocok dengan grafik');
  assert.strictEqual($('metric-daily-lbl').textContent.trim(), 'Jatah jajan harian (s/d 31 Des 2026)');
  assert.strictEqual($('metric-daily-val').textContent.trim(), 'Rp 100.000 / hr', 'Desktop jatah harian 3.100.000 / 31 hr = Rp 100.000 / hr');
  assert(/emerald/.test($('metric-daily-val').style.color), 'Desktop #metric-daily-val hijau saat positif');

  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  assert.strictEqual($('m-metric-end').textContent.trim(), 'Rp 3.100.000', 'APK #m-metric-end positif cocok dengan grafik');
  assert.strictEqual($('m-metric-jatah-lbl').textContent.trim(), 'Jatah jajan harian (s/d 31 Des 2026)');
  assert.strictEqual($('m-metric-jatah').textContent.trim(), '100rb/hr', 'APK jatah harian = 100rb/hr');
  assert(/emerald/.test($('m-metric-jatah').style.color), 'APK #m-metric-jatah hijau saat positif');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK year_end_projection_sync: grafik 31 Des, kotak kecil, label (inc jadwal tagihan), dan jatah jajan harian sinkron di Desktop & APK.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
