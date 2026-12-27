// Kartu "Uang Masuk & Keluar" (Verdelo .p4-mio-card): Penyesuaian saldo tidak dihitung, rentang bulan/tahun sinkron.
const assert = require('assert');
const { boot } = require('./ui.js');
(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click } = t;
  w.__today = '2026-12-01';
  w.matchMedia = (q) => ({ matches: /prefers-reduced-motion/.test(q), media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  w.switchYear(2026);
  w.S.adj = []; w.S.startMonth = 10; w.S.smManual = true; w.S.saldo = 5000000; w.S.items = []; w.S.paid = {}; w.S.skip = {};
  const P = w.kasLinked();
  P.tx = [
    { id: 'i1', d: '2026-11-15', t: '+', amt: 2000000, cat: 'Gaji', note: '' },
    { id: 'o1', d: '2026-11-20', t: '-', amt: 500000, cat: 'Makan', note: '' },
    { id: 'o2', d: '2026-12-05', t: '-', amt: 300000, cat: 'Transport', note: '' },
    { id: 'adj', d: '2026-12-10', t: '+', amt: 2500000, cat: 'Penyesuaian saldo', note: '' }
  ];
  w.renderAll();
  const root = $('tab-rincian');
  const mio = root.querySelector('.p4-mio-card');
  assert(mio, 'kartu Verdelo .p4-mio-card ada');
  click(mio.querySelector('[data-p4-range="year"]'));
  assert.strictEqual(mio.querySelectorAll('.p4-mio-col').length, 12, 'mode tahun: 12 kolom bulan Jan-Des');
  assert.strictEqual($('p4-val-inc').textContent.trim(), 'Rp 2.000.000', 'penyesuaian tidak dihitung sebagai pemasukan');
  assert.strictEqual($('p4-val-exp').textContent.trim(), 'Rp 800.000', 'total keluar 800.000');
  assert.strictEqual($('p4-val-net').textContent.trim(), 'Rp 1.200.000', 'selisih bersih 1.200.000');

  const html = w.monthFlowCard({ entries: [
    { d: '2026-11-01', t: '+', amt: 693000, cat: 'Gaji' },
    { d: '2026-12-01', t: '+', amt: 2500000, cat: 'Gaji' },
    { d: '2026-11-01', t: '-', amt: 6827500, cat: 'Tagihan' },
    { d: '2026-12-01', t: '-', amt: 4535000, cat: 'Tagihan' },
    { d: '2026-12-01', t: '+', amt: 2500000, cat: 'Penyesuaian saldo' }
  ] });
  assert(html.includes('Rp 3.193.000') && html.includes('Rp 11.362.500'), 'sanity check agregasi sesuai spesifikasi (fixture)');
  P.tx = [];
  w.renderAll();
  assert.strictEqual($('p4-val-inc').textContent.trim(), 'Rp 0', 'total masuk kembali Rp 0 saat kosong');
  assert.strictEqual($('p4-val-exp').textContent.trim(), 'Rp 0', 'total keluar kembali Rp 0 saat kosong');
  console.log('OK flow_monthly');
  w.close();
})().catch((e) => { console.error(e); process.exit(1); });
