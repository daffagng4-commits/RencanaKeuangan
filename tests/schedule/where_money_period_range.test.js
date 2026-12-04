const assert = require('assert');
const { boot } = require('./ui.js');

function click(el) {
  assert(el, 'elemen klik harus ada');
  el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function fire(el, type) {
  assert(el, 'elemen event harus ada');
  el.dispatchEvent(new el.ownerDocument.defaultView.Event(type, { bubbles: true, cancelable: true }));
}

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, errs } = t;
  const doc = w.document;

  // Kondisi auto: today = 1 Des 2026 (smEff = 11 / Des), tapi user mulai mencatat di Nov 2026 (startMonth = 10)
  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.startMonth = 10; // Nov
  delete w.S.smManual;
  w.S.saldo = 5000000;
  w.S.items = [
    { id: 'b11', name: 'Kos Nov', price: 1000000, n: 1, unit: 'sekali', start: '2026-11-28', cat: 'Penginapan', ch: [] },
    { id: 'b12', name: 'Internet Des', price: 300000, n: 1, unit: 'sekali', start: '2026-12-01', cat: 'Tagihan rutin', ch: [] },
  ];
  w.S.paid = {};
  w.S.skip = {};
  const P = w.kasLinked();
  P.tx = [
    { id: 'in11', d: '2026-11-26', t: '+', amt: 2000000, cat: 'Bonus', note: 'Bonus Nov' },
    { id: 'in12', d: '2026-12-01', t: '+', amt: 2500000, cat: 'Gaji', note: 'Gaji Des' },
  ];
  w.sbUser = null;
  w.renderAll();

  // === DESKTOP ===
  w.setShellMode('browser');
  const cardDesk = $('card-where-money');

  // 1. Filter Tahun (Keluar & Masuk): Nov + Des tetap ada + keterangan rentang tanggal
  click(cardDesk.querySelector('[data-where-period="y"]'));
  click(cardDesk.querySelector('[data-where-dir="out"]'));
  assert($('where-period-sub').textContent.includes('1 Nov') && $('where-period-sub').textContent.includes('31 Des 2026'),
    'Desktop Tahun Keluar harus tampilkan rentang 1 Nov – 31 Des 2026: ' + $('where-period-sub').textContent);
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 1.300.000', 'Desktop Tahun Keluar gabung Nov (1jt) + Des (300rb)');

  click(cardDesk.querySelector('[data-where-dir="in"]'));
  assert($('where-period-sub').textContent.includes('1 Nov') && $('where-period-sub').textContent.includes('31 Des 2026'),
    'Desktop Tahun Masuk harus tampilkan rentang 1 Nov – 31 Des 2026: ' + $('where-period-sub').textContent);
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 4.500.000', 'Desktop Tahun Masuk gabung Nov (2jt) + Des (2.5jt)');

  // 2. Filter Bulan (Keluar & Masuk): dropdown memuat Nov 2026 & Des 2026
  click(cardDesk.querySelector('[data-where-period="m"]'));
  const deskSel = $('where-month-select');
  const deskOpts = Array.from(deskSel.options).map((o) => o.value);
  assert(deskOpts.includes('10') && deskOpts.includes('11'), 'Dropdown Bulan Desktop harus memuat Nov (10) & Des (11): ' + deskOpts.join(','));
  deskSel.value = '10';
  fire(deskSel, 'change');
  assert($('where-period-sub').textContent.includes('November 2026') && $('where-period-sub').textContent.includes('30 Nov 2026'),
    'Desktop Bulan Nov Masuk harus tampilkan rentang November 2026: ' + $('where-period-sub').textContent);
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 2.000.000', 'Desktop Bulan Nov Masuk = Rp 2.000.000');

  click(cardDesk.querySelector('[data-where-dir="out"]'));
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 1.000.000', 'Desktop Bulan Nov Keluar = Rp 1.000.000');

  // 3. Filter Minggu (Keluar & Masuk): 25 Nov – 1 Des 2026 (lintas bulan) + keterangan rentang
  click(cardDesk.querySelector('[data-where-period="w"]'));
  assert($('where-period-sub').textContent.includes('25 Nov') && $('where-period-sub').textContent.includes('1 Des 2026'),
    'Desktop Minggu Keluar harus tampilkan rentang 25 Nov – 1 Des 2026: ' + $('where-period-sub').textContent);
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 1.300.000', 'Desktop Minggu Keluar sertakan Kos Nov (28 Nov)');

  click(cardDesk.querySelector('[data-where-dir="in"]'));
  assert.strictEqual($('top5-total-badge').textContent.trim(), 'Rp 4.500.000', 'Desktop Minggu Masuk sertakan Bonus Nov (26 Nov)');

  // === APK ===
  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  const mobRoot = $('mobile-app-shell');

  // 1. APK Filter Tahun (Keluar & Masuk)
  click(mobRoot.querySelector('[data-mwperiod="y"]'));
  click(mobRoot.querySelector('[data-mwdir="-"]'));
  assert($('m-where-period-sub').textContent.includes('1 Nov') && $('m-where-period-sub').textContent.includes('31 Des 2026'),
    'APK Tahun Keluar harus tampilkan rentang 1 Nov – 31 Des 2026: ' + $('m-where-period-sub').textContent);
  assert.strictEqual($('m-where-tot').textContent.trim(), 'Rp 1.300.000', 'APK Tahun Keluar = Rp 1.300.000');

  click(mobRoot.querySelector('[data-mwdir="+"]'));
  assert.strictEqual($('m-where-tot').textContent.trim(), 'Rp 4.500.000', 'APK Tahun Masuk = Rp 4.500.000');

  // 2. APK Filter Bulan (Keluar & Masuk)
  click(mobRoot.querySelector('[data-mwperiod="m"]'));
  const mobSel = $('m-where-month-select');
  assert(mobSel, 'Dropdown #m-where-month-select harus ada di APK');
  const mobOpts = Array.from(mobSel.options).map((o) => o.value);
  assert(mobOpts.includes('10') && mobOpts.includes('11'), 'Dropdown Bulan APK harus memuat Nov (10) & Des (11): ' + mobOpts.join(','));
  mobSel.value = '10';
  fire(mobSel, 'change');
  assert($('m-where-period-sub').textContent.includes('November 2026') && $('m-where-period-sub').textContent.includes('30 Nov 2026'),
    'APK Bulan Nov Masuk harus tampilkan rentang November 2026: ' + $('m-where-period-sub').textContent);
  assert.strictEqual($('m-where-tot').textContent.trim(), 'Rp 2.000.000', 'APK Bulan Nov Masuk = Rp 2.000.000');
  assert($('m-where-items').textContent.includes('Bonus'), 'APK Rincian Item Bulan Nov Masuk harus menampilkan Bonus: ' + $('m-where-items').textContent);

  click(mobRoot.querySelector('[data-mwdir="-"]'));
  assert.strictEqual($('m-where-tot').textContent.trim(), 'Rp 1.000.000', 'APK Bulan Nov Keluar = Rp 1.000.000');
  assert($('m-where-items').textContent.includes('Kos'), 'APK Rincian Item Bulan Nov Keluar harus menampilkan Kos: ' + $('m-where-items').textContent);

  // 3. APK Filter Minggu
  click(mobRoot.querySelector('[data-mwperiod="w"]'));
  assert($('m-where-period-sub').textContent.includes('25 Nov') && $('m-where-period-sub').textContent.includes('1 Des 2026'),
    'APK Minggu harus tampilkan rentang 25 Nov – 1 Des 2026: ' + $('m-where-period-sub').textContent);

  // === SINKRONISASI HERO APK, BAR CHART APK, & BAR CHART DESKTOP DENGAN JAR CHART (OPSI A) ===
  // Kembalikan ke filter Tahun & cek saat today = Des tapi data dimulai sejak Nov (mode auto) + ada Penyesuaian saldo
  P.tx.push({ id: 'adj12', d: '2026-12-01', t: '+', amt: 500000, cat: 'Penyesuaian saldo', note: 'Koreksi' });
  w.renderAll();

  // Desktop Bar Chart: pada mode default (bsPeriod = 'm') di Des, Nov tetap ikut + Penyesuaian saldo diabaikan
  w.setShellMode('browser');
  const deskBarFoot = $('bar-month-detail').textContent.replace(/\s+/g, ' ');
  assert(/Masuk Rp 4\.500\.000/.test(deskBarFoot) && /Keluar Rp 1\.300\.000/.test(deskBarFoot),
    'Desktop Bar Chart (periode aktif Nov–Des) harus sama dgn Jar Chart (4,5jt masuk / 1,3jt keluar, tanpa Penyesuaian): ' + deskBarFoot);

  // APK Hero, KPI Beban/Bulan, & Bar Chart: harus identik dengan Jar Chart (Nov–Des, tanpa Penyesuaian saldo)
  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  click(mobRoot.querySelector('[data-mwperiod="y"]'));
  click(mobRoot.querySelector('[data-mwdir="+"]'));
  const jarYearInc = $('m-where-tot').textContent.trim();
  click(mobRoot.querySelector('[data-mwdir="-"]'));
  const jarYearOut = $('m-where-tot').textContent.trim();

  assert.strictEqual($('m-hero-inc').textContent.trim(), jarYearInc, 'APK Hero Pemasukan setahun harus sama dengan Jar Chart Tahun Masuk (Rp 4.500.000)');
  assert.strictEqual($('m-hero-out').textContent.trim(), jarYearOut, 'APK Hero Pengeluaran setahun harus sama dengan Jar Chart Tahun Keluar (Rp 1.300.000)');
  assert($('m-hero-inc-sub') && $('m-hero-inc-sub').textContent.includes('Nov') && $('m-hero-inc-sub').textContent.includes('Des 2026'),
    'APK Hero sub-label Pemasukan harus menampilkan rentang Nov–Des 2026');
  assert($('m-hero-out-sub') && $('m-hero-out-sub').textContent.includes('Nov') && $('m-hero-out-sub').textContent.includes('Des 2026'),
    'APK Hero sub-label Pengeluaran harus menampilkan rentang Nov–Des 2026');
  assert($('m-bar-detail').textContent.includes('Rp 4.500.000') && $('m-bar-detail').textContent.includes('Rp 1.300.000'),
    'APK Bar Chart detail harus sama dengan Jar Chart (4,5jt masuk / 1,3jt keluar): ' + $('m-bar-detail').textContent);

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK where_money_period_range: filter Bulan/Minggu/Tahun menjaga bulan sejak saldo awal & menampilkan rentang tanggal di Desktop + APK.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
