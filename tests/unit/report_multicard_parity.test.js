const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function freshBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-29';
  const year = (opts && opts.year) || 2026;
  if (opts && opts.extraYears) {
    Object.keys(opts.extraYears).forEach((yk) => {
      const yNum = +yk;
      if (!w.ALL.data[yNum]) {
        const base = JSON.parse(JSON.stringify(w.ALL.data[2026] || {}));
        w.ALL.data[yNum] = Object.assign(base, {
          year: yNum,
          startMonth: 0,
          smManual: true,
          items: [],
          paid: {},
          skip: {},
          real: {},
          cards: [],
          saldo: 0,
        });
      }
      Object.assign(w.ALL.data[yNum], opts.extraYears[yk]);
    });
  }
  w.switchYear(year);
  w.S.startMonth = (opts && opts.startMonth != null) ? opts.startMonth : 0;
  w.S.smManual = true;
  w.S.items = (opts && opts.items) || [];
  w.S.paid = (opts && opts.paid) || {};
  w.S.skip = (opts && opts.skip) || {};
  w.S.real = (opts && opts.real) || {};
  w.S.cards = (opts && opts.cards) || [];
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  if (opts && opts.shell) w.setShellMode(opts.shell);
  w.renderAll();
  return t;
}

test('1a. Proyeksi Akhir Des & Jatah Harian positif selaras dengan helper Hero', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    startMonth: 11,
    cards: [{ id: 'c_main', bankId: 'cash', alias: 'Dompet Utama', bal: 3000000, active: true }],
    items: [],
    tx: [],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const c = w.calc();
    const expectedProj = w.brProjectedYearEndBal(c);
    const expectedAllow = w.brCalcYearEndDailyAllowance(expectedProj, 2026);
    const D = w.repData('m');
    const projRow = D.summary.find((r) => /Proyeksi Akhir Des/i.test(r[0]));
    const dailyRow = D.summary.find((r) => /Jatah Harian/i.test(r[0]));

    assert.ok(projRow && dailyRow, 'summary harus memuat Proyeksi Akhir Des & Jatah Harian');
    assert.equal(projRow[1], w.rp(expectedProj));
    assert.equal(dailyRow[1], w.rp(expectedAllow.daily) + ' / hr');
    assert.equal(D.meta && D.meta.projDanger, false);

    w.renderRepModal('m');
    const dangerEls = w.document.querySelectorAll('#modal-report .rep-kpi-v.is-rep-danger');
    assert.equal(dangerEls.length, 0, 'tidak boleh merah saat proyeksi positif');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('1b. Proyeksi Akhir Des <= 0 menampilkan Jatah Harian "Tidak ada" dan class merah', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    startMonth: 11,
    cards: [{ id: 'c_main', bankId: 'cash', alias: 'Dompet Utama', bal: 100000, active: true }],
    items: [{ id: 101, name: 'Sewa Rumah', cat: 'Hunian', price: 2500000, n: 1, unit: 'bulan', start: '2026-12-30', end: '', cnt: 0, ch: [] }],
    tx: [],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const D = w.repData('m');
    const dailyRow = D.summary.find((r) => /Jatah Harian/i.test(r[0]));
    assert.ok(dailyRow, 'baris Jatah Harian harus ada');
    assert.equal(dailyRow[1], 'Tidak ada', 'tidak boleh menampilkan angka minus');
    assert.ok(!/Rp\s*-/.test(dailyRow[1]), 'tidak boleh memuat Rp minus');

    w.renderRepModal('m');
    const deskDanger = w.document.querySelectorAll('#modal-report .rep-kpi-v.is-rep-danger');
    assert.equal(deskDanger.length, 1, 'Desktop KPI Proyeksi Akhir Des harus diberi .is-rep-danger');

    w.setShellMode('mobile-app');
    w.renderMobReportPreview('m');
    const apkDanger = w.document.querySelectorAll('#m-report-preview .m-tile-v.is-rep-danger');
    assert.equal(apkDanger.length, 1, 'APK KPI Proyeksi Akhir Des harus diberi .is-rep-danger');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('2. Transaksi terjadwal dipisahkan dari total, kartu, bulanan & kategori tetapi tampil [Terjadwal]', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    startMonth: 11,
    cards: [{ id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1234', bal: 2000000, active: true }],
    tx: [
      { id: 't_in', d: '2026-12-10', t: '+', amt: 500000, cat: 'Gaji', note: 'Bonus', cardId: 'c_bca', realized: true },
      { id: 't_real', d: '2026-12-29', t: '-', amt: 100000, cat: 'Makan & Minum', note: 'Makan Siang', cardId: 'c_bca', realized: true },
      { id: 't_sched', d: '2026-12-31', t: '-', amt: 900000, cat: 'Belanja', note: 'Rencana Belanja', cardId: 'c_bca' },
    ],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const D = w.repData('y');
    const inRow = D.summary.find((r) => /Total Pemasukan/i.test(r[0]));
    const outRow = D.summary.find((r) => /Total Pengeluaran/i.test(r[0]));
    assert.equal(inRow[1], w.rp(500000));
    assert.equal(outRow[1], w.rp(100000), 'transaksi terjadwal tidak boleh masuk Total Pengeluaran');

    const cardTbl = D.tables.find((tb) => tb.head === 'RINGKASAN KARTU & TUNAI');
    const bcaRow = cardTbl.rows.find((r) => /BCA Utama/.test(r[0]));
    assert.equal(bcaRow[3], w.rp(100000), 'PEMAKAIAN kartu tidak boleh menghitung transaksi terjadwal');

    const bulanTbl = D.tables.find((tb) => tb.head === 'PER BULAN');
    const desRow = bulanTbl.rows.find((r) => r[0] === 'Desember');
    assert.ok(desRow, 'baris Desember harus ada di PER BULAN');
    assert.equal(desRow[2], w.rp(100000), 'PER BULAN Des KELUAR hanya menghitung realisasi');

    const catTbl = D.tables.find((tb) => tb.head === 'RINGKASAN PENGELUARAN PER KATEGORI');
    assert.ok(catTbl, 'tabel RINGKASAN PENGELUARAN PER KATEGORI wajib ada');
    assert.equal(catTbl.rows.length, 1, 'kategori Belanja terjadwal tidak boleh muncul');
    assert.equal(catTbl.rows[0][0], 'Makan & Minum');
    assert.equal(catTbl.rows[0][3], w.rp(100000));

    const txTbl = D.tables.find((tb) => tb.head === 'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN');
    const schedRow = txTbl.rows.find((r) => /Rencana Belanja/.test(r[1]));
    assert.ok(schedRow, 'transaksi terjadwal tetap tampil di rincian');
    assert.ok(schedRow[1].startsWith('[Terjadwal] '), 'nama harus diawali [Terjadwal] ');
    assert.match(txTbl.total[0], /1 terjadwal belum dihitung/i);
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('3. Rentang tanggal lintas tahun mengisolasi profil 2027 dan tahun lampau 2025', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2027,
    startMonth: 0,
    extraYears: {
      2025: { startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, cards: [] },
      2026: { startMonth: 11, smManual: true, items: [], paid: {}, skip: {}, real: {}, cards: [] },
    },
    cards: [{ id: 'c_27', bankId: 'cash', alias: 'Dompet 2027', bal: 1500000, active: true }],
    tx: [
      { id: 'tx_2026', d: '2026-12-29', t: '-', amt: 250000, cat: 'Makan & Minum', note: 'Transaksi 2026', cardId: 'c_27', realized: true },
      { id: 'tx_2027', d: '2027-01-01', t: '-', amt: 75000, cat: 'Transportasi', note: 'Transaksi 2027', cardId: 'c_27', realized: true },
    ],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    ['d', 'w', 'm', 'y'].forEach((k) => {
      const D = w.repData(k);
      const txTbl = D.tables.find((tb) => tb.head === 'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN');
      const leaked = txTbl.rows.some((r) => /Transaksi 2026/.test(r[1]));
      assert.equal(leaked, false, `periode ${k} tahun 2027 tidak boleh membocorkan transaksi 2026`);
      assert.match(D.subtitle, /2027/, `subtitle periode ${k} harus merujuk 2027`);
    });
    assert.match(w.repData('d').subtitle, /1 Jan 2027/i);
    assert.match(w.repData('w').subtitle, /1 Jan 2027.*7 Jan 2027/i);
    assert.match(w.repData('m').subtitle, /Januari 2027/i);

    w.switchYear(2025);
    assert.match(w.repData('d').subtitle, /31 Des 2025/i);
    assert.match(w.repData('w').subtitle, /25 Des 2025.*31 Des 2025/i);
    assert.match(w.repData('m').subtitle, /Desember 2025/i);
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('4. Total kartu nonaktif menampilkan saldo asli (bukan Rp 0)', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    cards: [
      { id: 'c_act', bankId: 'bca', alias: 'BCA Aktif', last4: '1111', bal: 2000000, active: true },
      { id: 'c_off', bankId: 'mandiri', alias: 'Mandiri Off', last4: '2222', bal: 500000, active: false },
    ],
    tx: [],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const D = w.repData('m');
    const cardTbl = D.tables.find((tb) => tb.head === 'RINGKASAN KARTU & TUNAI');
    assert.ok(cardTbl.total[0].includes('1 nonaktif: ' + w.rp(500000)), 'harus memuat saldo kartu nonaktif Rp 500.000');
    assert.equal(cardTbl.total[1], w.rp(2000000));
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('5. Tagihan Dilewati dikecualikan dari Total Tagihan Aktif', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    startMonth: 11,
    cards: [{ id: 'c_main', bankId: 'cash', alias: 'Dompet', bal: 1000000, active: true }],
    items: [
      { id: 1, name: 'Internet', cat: 'Utilitas', price: 100000, n: 1, unit: 'bulan', start: '2026-12-10', end: '', cnt: 0, ch: [] },
      { id: 2, name: 'Listrik', cat: 'Utilitas', price: 200000, n: 1, unit: 'bulan', start: '2026-12-15', end: '', cnt: 0, ch: [] },
      { id: 3, name: 'Langganan', cat: 'Hiburan', price: 300000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, ch: [] },
    ],
    paid: { '1|2026-12-10': 1 },
    skip: { '3|2026-12-20': 1 },
    tx: [],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const D = w.repData('m');
    const bilTbl = D.tables.find((tb) => tb.head === 'JADWAL TAGIHAN');
    assert.equal(bilTbl.rows.length, 3, 'ketiga baris tagihan tetap tampil');
    assert.equal(bilTbl.total[0], 'Total Tagihan Aktif (1 dilewati)');
    assert.equal(bilTbl.total[1], w.rp(300000));
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('6 & 7. Tabel RINGKASAN PENGELUARAN PER KATEGORI, urutan D.tables, dan PDF A4 valid', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    cards: [{ id: 'c_main', bankId: 'cash', alias: 'Dompet', bal: 5000000, active: true }],
    tx: [
      { id: 'e1', d: '2026-12-05', t: '-', amt: 150000, cat: 'Belanja', note: 'Groceries', cardId: 'c_main', realized: true },
      { id: 'e2', d: '2026-12-12', t: '-', amt: 50000, cat: 'Belanja', note: 'Snacks', cardId: 'c_main', realized: true },
      { id: 'e3', d: '2026-12-15', t: '-', amt: 300000, cat: 'Makan & Minum', note: 'Dinner', cardId: 'c_main', realized: true },
      { id: 'e4', d: '2026-12-31', t: '-', amt: 400000, cat: 'Hiburan', note: 'Future Ticket', cardId: 'c_main' },
    ],
    shell: 'browser',
  });
  const { w, errs } = t;
  try {
    const D = w.repData('y');
    const heads = Array.from(D.tables.map((tb) => tb.head));
    assert.deepEqual(heads, [
      'RINGKASAN KARTU & TUNAI',
      'PER BULAN',
      'RINGKASAN PENGELUARAN PER KATEGORI',
      'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN',
      'JADWAL TAGIHAN',
      'UTANG & PIUTANG AKTIF',
    ]);

    const catTbl = D.tables.find((tb) => tb.head === 'RINGKASAN PENGELUARAN PER KATEGORI');
    const wSum = catTbl.cols.reduce((s, col) => s + col.w, 0);
    assert.equal(wSum, 100);
    assert.deepEqual(Array.from(catTbl.cols.map((c) => c.w)), [36, 18, 18, 28]);
    assert.equal(catTbl.rows[0][0], 'Makan & Minum');
    assert.equal(catTbl.rows[0][1], '1x');
    assert.equal(catTbl.rows[0][2], '60%');
    assert.equal(catTbl.rows[0][3], w.rp(300000));
    assert.equal(catTbl.rows[1][0], 'Belanja');
    assert.equal(catTbl.rows[1][1], '2x');
    assert.equal(catTbl.rows[1][2], '40%');
    assert.equal(catTbl.rows[1][3], w.rp(200000));
    assert.equal(catTbl.total[1], w.rp(500000));

    // Empty state on a day with 0 realized expense
    const emptyDay = w.repData('d');
    const emptyCat = emptyDay.tables.find((tb) => tb.head === 'RINGKASAN PENGELUARAN PER KATEGORI');
    assert.equal(emptyCat.total, null);
    assert.match(emptyCat.rows[0][0], /Belum ada pengeluaran realisasi/i);

    const pdfBytes = w.repPdf(D);
    assert.ok(pdfBytes instanceof w.Uint8Array || pdfBytes instanceof Uint8Array, 'repPdf mengembalikan byte array');
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
    assert.equal(header, '%PDF-');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('8. Pratinjau APK #m-report-preview hanya 6 kartu KPI tanpa tabel', async () => {
  const t = await freshBoot({
    today: '2026-12-29',
    year: 2026,
    cards: [{ id: 'c_main', bankId: 'cash', alias: 'Dompet', bal: 2000000, active: true }],
    tx: [
      { id: 'e1', d: '2026-12-10', t: '-', amt: 100000, cat: 'Makan & Minum', note: 'Kopi', cardId: 'c_main', realized: true },
    ],
    shell: 'mobile-app',
  });
  const { w, $, errs } = t;
  try {
    ['m', 'y'].forEach((k) => {
      w.renderMobReportPreview(k);
      const box = $('m-report-preview');
      assert.equal(box.querySelectorAll('.p18-apk-rep-kpis .m-tile').length, 6, `periode ${k} harus tepat 6 KPI tile`);
      assert.equal(box.querySelectorAll('.p18-rep-sec').length, 0, `periode ${k} tidak boleh ada .p18-rep-sec`);
      assert.equal(box.querySelectorAll('table').length, 0, `periode ${k} tidak boleh ada <table>`);
    });

    w.setShellMode('browser');
    w.renderRepModal('y');
    const deskText = $('modal-report').textContent;
    assert.ok(deskText.includes('RINGKASAN PENGELUARAN PER KATEGORI'), 'Desktop modal tetap menampilkan tabel kategori');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
