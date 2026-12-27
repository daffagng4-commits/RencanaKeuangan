/**
 * Uji Unit Fase 2 — 6 Engine Bersama Produksi (Desktop & APK):
 *   1. Due-Date 3-Tingkat (js/core/reminders.js)
 *   2. Katalog Kartu Debit & Tunai + Engine Pindah Saldo (js/core/cards.js)
 *   3. Auto Brand Logo Hybrid 3-Layer (js/core/brands.js)
 *   4. Laporan PDF A4 Multi-Kartu & Tunai (js/ui/report.js)
 *   5. Cadangan .JSON v2, .CSV (3 jenis), .ICS & Impor Aman (js/core/backup-v2.js)
 *   6. Smart Input & Parser Struk OCR Indonesia (js/core/smart-input.js)
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PDFDocument } = require('pdf-lib');
const { loadCore, newYear, item } = require('../helpers/core');

const ROOT = path.join(__dirname, '..', '..');

function loadWithReport(extra) {
  const c = loadCore(Object.assign({ document: { addEventListener() {} } }, extra));
  vm.runInContext(
    'function kasRows(p){return p.tx;}' +
      fs.readFileSync(path.join(ROOT, 'js', 'ui', 'report.js'), 'utf8'),
    c,
    { filename: 'report.js' },
  );
  return c;
}

// ---------------------------------------------------------------------------
// Engine 1 — Due-Date 3-Tingkat
// ---------------------------------------------------------------------------
test('Engine 1: rkParseIsoUtcMs & rkBillDueStatus 3-tingkat, kabisat, lintas tahun', () => {
  const c = loadCore();
  assert.equal(typeof c.rkParseIsoUtcMs, 'function');
  assert.equal(typeof c.rkBillDueStatus, 'function');

  assert.ok(Number.isFinite(c.rkParseIsoUtcMs('2026-12-20')));
  assert.ok(Number.isFinite(c.rkParseIsoUtcMs('2026-12-20T09:30:00Z')));
  assert.ok(Number.isNaN(c.rkParseIsoUtcMs('2026-13-01')));
  assert.ok(Number.isNaN(c.rkParseIsoUtcMs('2026-02-30')));
  assert.ok(Number.isNaN(c.rkParseIsoUtcMs('bukan-tanggal')));

  const late = c.rkBillDueStatus('2026-12-17', '2026-12-20');
  assert.equal(late.diff, -3);
  assert.equal(late.state, 'overdue');
  assert.equal(late.isOverdue, true);
  assert.equal(late.isToday, false);
  assert.equal(late.isUpcoming, false);
  assert.equal(late.relLabel, 'Terlambat 3 hari');
  assert.equal(late.apkDateCls, 'is-urgent');
  assert.equal(late.deskCls, 'is-overdue');
  assert.equal(late.apkDotCls, 'is-late');

  const today = c.rkBillDueStatus('2026-12-20', '2026-12-20');
  assert.equal(today.diff, 0);
  assert.equal(today.state, 'today');
  assert.equal(today.isToday, true);
  assert.equal(today.relLabel, 'Hari ini');
  assert.equal(today.actionSheetPrefix, 'Jatuh tempo hari ini');
  assert.equal(today.apkDateCls, 'is-today');
  assert.equal(today.deskCls, 'is-today');

  const tmr = c.rkBillDueStatus('2026-12-21', '2026-12-20');
  assert.equal(tmr.diff, 1);
  assert.equal(tmr.state, 'upcoming');
  assert.equal(tmr.relLabel, 'Besok');
  assert.equal(tmr.apkDateCls, '');
  assert.equal(tmr.deskCls, '');
  assert.equal(tmr.apkDotCls, 'is-soon');

  const soon5 = c.rkBillDueStatus('2026-12-25', '2026-12-20');
  assert.equal(soon5.diff, 5);
  assert.equal(soon5.relLabel, '5 hari lagi');

  // Lintas bulan / tahun & tahun kabisat
  assert.equal(c.rkBillDueStatus('2027-01-02', '2026-12-30').diff, 3);
  assert.equal(c.rkBillDueStatus('2028-03-01', '2028-02-28').diff, 2);
  assert.equal(c.rkBillDueStatus('2027-03-01', '2027-02-28').diff, 1);

  // Input numerik langsung
  const numLate = c.rkBillDueStatus(-2);
  assert.equal(numLate.diff, -2);
  assert.equal(numLate.state, 'overdue');
  assert.equal(numLate.relLabel, 'Terlambat 2 hari');
});

// ---------------------------------------------------------------------------
// Engine 2 — Katalog Kartu Debit & Tunai + Engine Pindah Saldo
// ---------------------------------------------------------------------------
test('Engine 2: katalog 152 .webp utuh, hidrasi kartu, sinkron saldo, transfer atomik & rollback', () => {
  const c = loadCore();
  assert.ok(Array.isArray(c.ID_DEBIT_CATALOG), 'ID_DEBIT_CATALOG wajib ada');
  assert.ok(c.ID_DEBIT_CATALOG.some((b) => b.id === 'tunai'), 'preset tunai wajib ada');
  assert.ok(c.ID_DEBIT_CATALOG.length >= 39, 'tunai + >= 38 bank/e-wallet');

  let artCount = 0;
  for (const bank of c.ID_DEBIT_CATALOG) {
    for (const tier of bank.tiers) {
      if (tier.art) {
        const full = path.join(ROOT, tier.art);
        assert.ok(fs.existsSync(full), 'aset kartu hilang: ' + tier.art);
        assert.ok(fs.statSync(full).size > 0, 'aset kartu kosong: ' + tier.art);
        artCount++;
      }
    }
  }
  assert.equal(artCount, 152, 'seluruh 152 file .webp katalog wajib terverifikasi');

  const hDebit = c.rkHydrateCard({ id: 'c1', bankId: 'bca', tierId: 'bca-xpresi', alias: 'Xpresi', last4: '9104', bal: 500000 });
  assert.equal(hDebit.isCash, false);
  assert.equal(hDebit.kind, 'debit');
  assert.equal(hDebit.artImg, 'assets/cards/bca-xpresi.webp');
  assert.equal(hDebit.last4, '9104');

  const hCash = c.rkHydrateCard({ id: 'cash1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', bal: 200000 });
  assert.equal(hCash.isCash, true);
  assert.equal(hCash.kind, 'cash');
  assert.equal(hCash.last4, '');
  assert.equal(c.fmtCardSubline(hCash), 'Tunai · Kas Fisik');
  assert.equal(c.fmtCardCompact(hDebit), 'Xpresi · •••• 9104');

  // Setup state 2 kartu aktif + 1 nonaktif
  const Y = newYear(c, 2026, {
    saldo: 0,
    cards: [
      { id: 'mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Debit Utama', last4: '4820', active: true, bal: 1000000 },
      { id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 200000 },
      { id: 'blu-off', bankId: 'blu', tierId: 'blu-debit', alias: 'Arsip', last4: '7219', active: false, bal: 999000 },
    ],
  });
  c.ALL.kas = { pr: { utama: { id: 'utama', name: 'Utama', saldo: 0, link: true, tx: [] } } };
  assert.equal(c.rkSyncYearSaldoFromCards(2026), 1200000);
  assert.equal(c.ALL.data[2026].saldo, 1200000);
  assert.equal(c.S.saldo, 1200000);
  assert.equal(c.rkGetYearCards(2026).length, 3);

  // Validasi penolakan tanpa mutasi & tanpa snapshot
  const P = c.ALL.kas.pr.utama;
  assert.equal(c.rkCreateTransferPair({ year: 2026, fromCardId: 'mandiri', toCardId: 'mandiri', amount: 10000 }).code, 'SAME_CARD');
  assert.equal(c.rkCreateTransferPair({ year: 2026, fromCardId: 'mandiri', toCardId: 'blu-off', amount: 10000 }).code, 'INVALID_CARD');
  assert.equal(c.rkCreateTransferPair({ year: 2026, fromCardId: 'mandiri', toCardId: 'tunai-1', amount: 0 }).code, 'INVALID_AMOUNT');
  assert.equal(c.rkCreateTransferPair({ year: 2026, fromCardId: 'mandiri', toCardId: 'tunai-1', amount: 10000, adminFee: -100 }).code, 'INVALID_FEE');
  assert.equal(c.rkCreateTransferPair({ year: 2026, fromCardId: 'mandiri', toCardId: 'tunai-1', amount: 1000000, adminFee: 2500 }).code, 'INSUFFICIENT_BALANCE');
  assert.equal(P.tx.length, 0);
  assert.equal(c.snapList().length, 0);

  // Sukses pindah saldo Rp 400.000 + admin Rp 2.500
  const okRes = c.rkCreateTransferPair({
    year: 2026,
    fromCardId: 'mandiri',
    toCardId: 'tunai-1',
    amount: 400000,
    adminFee: 2500,
    date: '2026-12-18',
    note: 'Tarik tunai',
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.createdIds.length, 3);
  assert.equal(P.tx.length, 3);
  assert.equal(c.snapList()[0].l, 'Sebelum pindah saldo');

  const mCard = Y.cards.find((x) => x.id === 'mandiri');
  const tCard = Y.cards.find((x) => x.id === 'tunai-1');
  assert.equal(c.cardCurrentBal(mCard, 2026, P), 597500);
  assert.equal(c.cardCurrentBal(tCard, 2026, P), 600000);

  const info = c.rkResolveTransferInfo(okRes.outTx, 2026);
  assert.equal(info.isTrf, true);
  assert.equal(info.fromName, 'Debit Utama');
  assert.equal(info.toName, 'Dompet Tunai');
  assert.equal(info.feeAmt, 2500);
  assert.ok(info.feeTx && info.feeTx.isTransferFee === true);

  // Rollback atomik
  const rb = c.rkRollbackTransferGroup(okRes.groupId);
  assert.equal(rb.ok, true);
  assert.equal(rb.removedCount, 3);
  assert.equal(P.tx.length, 0);
  assert.equal(c.snapList()[0].l, 'Sebelum batalkan pindah saldo');
  assert.equal(c.cardCurrentBal(mCard, 2026, P), 1000000);
  assert.equal(c.cardCurrentBal(tCard, 2026, P), 200000);
});

// ---------------------------------------------------------------------------
// Engine 3 — Auto Brand Logo Hybrid 3-Layer
// ---------------------------------------------------------------------------
test('Engine 3: Auto Brand Logo, antiRx, strip TLD, cache produksi, sync paid txs', () => {
  const c = loadCore();
  assert.equal(c.BRAND_CACHE_KEY, 'rk_brand_online_cache_v1');
  assert.equal(c.BRAND_LOCAL_SVGS, undefined);
  assert.equal(c.resolveItemBrand, undefined); // pastikan tidak tabrakan nama lama bila tidak diperlukan
  assert.equal(typeof c.rkResolveItemBrand, 'function');

  assert.equal(c.rkResolveItemBrand('Netflix').domain, 'netflix.com');
  assert.equal(c.rkResolveItemBrand('Spotify Premium').domain, 'spotify.com');
  assert.equal(c.rkResolveItemBrand('Listrik PLN').domain, 'plniconplus.com');
  assert.equal(c.rkResolveItemBrand('Gojek ke kantor').domain, 'gojek.com');
  assert.equal(c.rkResolveItemBrand('Belanja Tokopedia').domain, 'tokopedia.com');
  assert.equal(c.rkResolveItemBrand('Transfer BCA').domain, 'bca.co.id');
  assert.equal(c.rkResolveItemBrand('Belanja Indomaret').domain, 'klikindomaret.com');

  // antiRx ketat untuk "dana"
  assert.equal(c.rkResolveItemBrand('Dana darurat'), null);
  assert.equal(c.rkResolveItemBrand('Sumber dana'), null);
  assert.equal(c.rkResolveItemBrand('Top up DANA').domain, 'dana.id');
  assert.equal(c.rkResolveItemBrand('DANA').domain, 'dana.id');

  // strip domain TLD
  const s1 = c.rkStripBrandDomain('bronsonvitamins.com');
  assert.equal(s1.cleanName, 'Bronson');
  assert.equal(s1.brandOnlineDomain, 'bronsonvitamins.com');
  const s2 = c.rkStripBrandDomain('tokokopi.co.id');
  assert.equal(s2.cleanName, 'tokokopi');
  assert.equal(s2.brandOnlineDomain, 'tokokopi.co.id');

  // Output HTML bebas label Offline/Online dan bebas tombol Pakai Kategori
  const iconHtml = c.rkBrandIconHtml({ name: 'Netflix', cat: 'Hiburan' }, 32);
  const stripHtml = c.rkBrandPreviewStripHtml({ text: 'Netflix', cat: 'Hiburan' });
  const stripCatHtml = c.rkBrandPreviewStripHtml({ text: 'Toko Unik', cat: 'Belanja' });
  for (const html of [iconHtml, stripHtml, stripCatHtml]) {
    assert.ok(!/>Online</i.test(html), 'tidak boleh ada badge Online');
    assert.ok(!/>Offline</i.test(html), 'tidak boleh ada badge Offline');
    assert.ok(!/Logo Online|Logo Offline/i.test(html), 'tidak boleh ada label Logo Online/Offline');
    assert.ok(!/Pakai Kategori/i.test(html), 'tidak boleh ada tombol Pakai Kategori');
  }

  // Cache tersinkron dengan localStorage produksi
  c.rkSaveBrandOnlineCache('Kopi Tuku', 'tokokopituku.com');
  assert.equal(c.rkGetBrandOnlineCache('Kopi Tuku'), 'tokokopituku.com');
  assert.ok(JSON.parse(c.localStorage.getItem('rk_brand_online_cache_v1'))['kopi tuku'] === 'tokokopituku.com');
  c.localStorage.removeItem('rk_brand_online_cache_v1');
  assert.equal(c.rkGetBrandOnlineCache('Kopi Tuku'), '', 'cache memori ikut bersih bila localStorage dihapus');

  // Sync ke transaksi lunas yang tertaut
  const Y = newYear(c, 2026, {
    items: [item({ id: 77, name: 'bronsonvitamins.com', cat: 'Kesehatan', brandMode: 'auto', brandOnlineDomain: 'bronsonvitamins.com' })],
    real: { '77|2026-12-05': { tx: 'tx-77' } },
  });
  c.ALL.kas = {
    pr: {
      utama: {
        id: 'utama',
        name: 'Utama',
        link: true,
        tx: [{ id: 'tx-77', d: '2026-12-05', t: '-', amt: 150000, cat: 'Belanja', note: 'Lama' }],
      },
    },
  };
  c.rkSyncPaidTxsForBillItem(Y.items[0]);
  const updated = c.ALL.kas.pr.utama.tx[0];
  assert.equal(updated.cat, 'Kesehatan');
  assert.equal(updated.note, 'Bronson');
  assert.equal(updated.brandMode, 'auto');
  assert.equal(updated.brandOnlineDomain, 'bronsonvitamins.com');
});

// ---------------------------------------------------------------------------
// Engine 4 — Laporan PDF A4 Multi-Kartu & Tunai
// ---------------------------------------------------------------------------
test('Engine 4: repData & repPdf multi-kartu + transfer tanpa double-count & xref valid', async () => {
  const c = loadWithReport();
  const y = +c.todayISO().slice(0, 4);
  const mk = c.todayISO().slice(0, 7);
  newYear(c, y, {
    saldo: 1200000,
    items: [item({ id: 1, name: 'Wifi', price: 300000, start: mk + '-10', cat: 'Tagihan rutin' })],
    cards: [
      { id: 'c-bca', bankId: 'bca', tierId: 'bca-gpn-blue', alias: 'BCA Harian', last4: '1111', active: true, bal: 1000000 },
      { id: 'c-cash', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 200000 },
      { id: 'c-off', bankId: 'blu', tierId: 'blu-debit', alias: 'Simpanan', last4: '2222', active: false, bal: 500000 },
    ],
  });
  c.ALL.kas = {
    pr: {
      utama: {
        id: 'utama',
        name: 'Utama',
        link: true,
        tx: [{ id: 'g1', d: mk + '-02', t: '+', amt: 1000000, cat: 'Gaji', note: 'Gaji', cardId: 'c-bca' }],
      },
    },
  };
  const tr = c.rkCreateTransferPair({
    year: y,
    fromCardId: 'c-bca',
    toCardId: 'c-cash',
    amount: 300000,
    adminFee: 2500,
    date: mk + '-05',
    note: 'Tarik ATM',
  });
  assert.equal(tr.ok, true);

  for (const kind of ['m', 'y']) {
    const rep = c.repData(kind);
    assert.deepEqual(
      Array.from(rep.summary.slice(0, 3), (x) => x[1]),
      ['Rp 1.000.000', 'Rp 2.500', 'Rp 997.500'],
      'transfer 300rb tidak boleh double-count di ' + kind,
    );
    const cardTbl = rep.tables.find((t) => t.head === 'RINGKASAN KARTU & TUNAI');
    const trfTbl = rep.tables.find((t) => t.head === 'MUTASI PINDAH SALDO');
    assert.ok(cardTbl, 'tabel RINGKASAN KARTU & TUNAI wajib ada di ' + kind);
    assert.ok(trfTbl, 'tabel MUTASI PINDAH SALDO wajib ada di ' + kind);
    assert.ok(cardTbl.rows.some((r) => r[2] === 'Aktif'));
    assert.ok(cardTbl.rows.some((r) => r[2] === 'Nonaktif'));
    assert.equal(cardTbl.total[1], 'Rp 2.197.500'); // 1.2jt awal + 1jt gaji - 2.5rb admin

    const pdfBytes = c.repPdf(rep);
    assert.equal(Buffer.from(pdfBytes.slice(0, 8)).toString('ascii'), '%PDF-1.4');
    const doc = await PDFDocument.load(Buffer.from(pdfBytes));
    assert.ok(doc.getPageCount() >= 1);
  }
});

// ---------------------------------------------------------------------------
// Engine 5 — Cadangan .JSON v2, .CSV 3 jenis, .ICS & Impor Aman
// ---------------------------------------------------------------------------
test('Engine 5: Backup JSON v2 (prod/proto/v1), CSV aman, ICS 2 VALARM', () => {
  const c = loadCore();
  const Y = newYear(c, 2026, {
    saldo: 1000000,
    items: [
      item({ id: 101, name: '=SUM(1,1)', price: 100000, start: '2026-12-10', cat: 'Tagihan rutin' }),
      item({ id: 102, name: 'Listrik', price: 250000, start: '2026-12-15', cat: 'Tagihan rutin' }),
    ],
    paid: {},
    skip: { '102|2026-12-15': 1 },
    cards: [
      { id: 'c1', bankId: 'bca', tierId: 'bca-gpn-blue', alias: 'BCA', last4: '1234', active: true, bal: 700000 },
      { id: 'c2', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet', active: true, bal: 300000 },
    ],
  });
  c.ALL.kas = {
    pr: {
      utama: {
        id: 'utama',
        name: 'Utama',
        link: true,
        tx: [{ id: 'tx-safe', d: '2026-12-01', t: '-', amt: 5000, cat: 'Makanan', note: '+cmd|calc', cardId: 'c1' }],
      },
    },
  };
  c.rkCreateTransferPair({
    year: 2026,
    fromCardId: 'c1',
    toCardId: 'c2',
    amount: 200000,
    adminFee: 2500,
    date: '2026-12-02',
    note: '@SUM(A1)',
  });
  c.rkSaveBrandOnlineCache('Toko A', 'tokoa.id');

  // Payload v2 produksi bebas artefak proto
  const payload = c.rkBuildBackupPayloadV2();
  assert.equal(payload.rkBackupVersion, 2);
  assert.equal(payload.schemaVersion, 4);
  assert.equal(payload.cardsByYear, undefined);
  assert.equal(payload.txMeta, undefined);
  assert.ok(payload.ALL && payload.brandOnlineCache);

  // CSV aman: BOM + netralisasi formula + 1 baris transfer + bulan tanpa double-count
  const csvTxObj = c.rkBuildExportCsv('tx', 2026);
  const csvTx = csvTxObj.csv;
  assert.equal(csvTxObj.filename, 'riwayat-transaksi-2026.csv');
  assert.ok(Array.isArray(csvTxObj.rows));
  assert.ok(csvTx.startsWith('\uFEFF'), 'CSV tx harus ber-BOM UTF-8');
  assert.ok(csvTx.includes("'+cmd|calc"), 'leading + harus dinetralkan');
  assert.ok(csvTx.includes("'@SUM(A1)"), 'leading @ harus dinetralkan');
  const trfRows = csvTx.split(/\r?\n/).filter((l) => l.includes(';Pindah Saldo;Pindah Saldo;'));
  assert.equal(trfRows.length, 1, '1 grup pindah saldo = tepat 1 baris CSV tx');

  const csvItemsObj = c.rkBuildExportCsv('items', 2026);
  const csvItems = csvItemsObj.csv;
  assert.equal(csvItemsObj.filename, 'daftar-tagihan-jadwal-2026.csv');
  assert.ok(csvItems.startsWith('\uFEFF'));
  assert.ok(csvItems.includes("'=SUM(1,1)"), 'leading = harus dinetralkan');
  assert.equal(c.rkCsvSafeCell('-cmd'), "'-cmd");

  const csvBulanObj = c.rkBuildExportCsv('bulan', 2026);
  const csvBulan = csvBulanObj.csv;
  assert.equal(csvBulanObj.filename, 'ringkasan-bulanan-2026.csv');
  assert.ok(csvBulan.startsWith('\uFEFF'));
  const desLine = csvBulan.split(/\r?\n/).find((l) => l.startsWith('Des 2026;'));
  assert.ok(desLine, 'baris Des 2026 wajib ada');
  const desCols = desLine.split(';');
  assert.equal(desCols[1], '0', 'transfer tidak boleh masuk kolom Masuk bulan');
  assert.equal(desCols[2], '7500', 'Keluar bulan hanya 5000 + 2500 admin (bukan 200000 transfer)');

  // ICS valid dengan 2 VALARM & lewati skip
  const icsObj = c.rkBuildExportIcs(2026);
  const ics = icsObj.ics;
  assert.equal(icsObj.filename, 'tagihan-2026.ics');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
  assert.ok(ics.includes('TRIGGER:-PT15H'));
  assert.ok(ics.includes('TRIGGER:PT9H'));
  assert.ok(!ics.includes('Listrik'), 'tagihan yang dilewati tidak boleh diekspor ke ICS');

  // Round-trip replace & merge (prod v2)
  const inspV2 = c.rkInspectBackupJson(payload);
  assert.equal(inspV2.version, 2);
  assert.equal(inspV2.cardCount, 2);
  const c2 = loadCore();
  newYear(c2, 2026, { items: [item({ id: 999, name: 'Lama', price: 1000, start: '2026-12-01' })] });
  const repRes = c2.rkApplyBackupImport(inspV2, 'replace');
  assert.equal(repRes.ok, true);
  assert.equal(c2.snapList()[0].l, 'Sebelum impor cadangan');
  assert.equal(c2.ALL.data[2026].cards.length, 2);

  // Merge mempertahankan ID non-bentrok agar billItemId/S.real utuh
  const cMerge = loadCore();
  newYear(cMerge, 2026, {
    items: [item({ id: 555, name: 'Eksisting', price: 50000, start: '2026-12-01' })],
    cards: [{ id: 'c-ex', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Lokal', active: true, bal: 100000 }],
  });
  cMerge.ALL.kas = { pr: { utama: { id: 'utama', name: 'Utama', link: true, tx: [] } } };
  const incProto = {
    rkBackupVersion: 2,
    ALL: {
      year: 2026,
      data: {
        2026: {
          saldo: 500000,
          items: [item({ id: 777, name: 'Unik Proto', price: 80000, start: '2026-12-20' })],
          paid: { '777|2026-12-20': 1 },
          real: { '777|2026-12-20': { tx: 'tx-p777' } },
        },
      },
      kas: {
        pr: {
          utama: {
            id: 'utama',
            name: 'Utama',
            link: true,
            tx: [{ id: 'tx-p777', d: '2026-12-20', t: '-', amt: 80000, cat: 'Langganan', note: 'Unik Proto' }],
          },
        },
      },
    },
    cardsByYear: {
      2026: [{ id: 'c-proto', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Jago', last4: '0391', active: true, bal: 500000 }],
    },
    txMeta: {
      'tx-p777': { cardId: 'c-proto', billItemId: 777, billDateKey: '2026-12-20', scheduleKey: '777|2026-12-20' },
    },
    brandOnlineCache: { 'unik proto': 'unik.id' },
  };
  const inspProto = cMerge.rkInspectBackupJson(incProto);
  assert.equal(inspProto.cardCount, 1);
  const mgRes = cMerge.rkApplyBackupImport(inspProto, 'merge');
  assert.equal(mgRes.ok, true);
  assert.ok(cMerge.ALL.data[2026].items.some((x) => x.id === 777), 'ID non-bentrok wajib dipertahankan');
  assert.ok(cMerge.ALL.data[2026].cards.some((x) => x.id === 'c-proto'), 'cardsByYear proto wajib dilebur ke ALL.data[y].cards');
  assert.equal(cMerge.ALL.kas.pr.utama.tx[0].cardId, 'c-proto', 'txMeta proto wajib dilebur ke P.tx[]');
  assert.equal(String(cMerge.ALL.kas.pr.utama.tx[0].billItemId), '777');
  assert.equal(cMerge.ALL.data[2026].real['777|2026-12-20'].tx, 'tx-p777');

  // Impor v1 lama (legacy-sv3-user.json -> Dompet Utama Rp 0 drift)
  const legacyRaw = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-user.json'), 'utf8'));
  const legacyExp = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'legacy-sv3-expected.json'), 'utf8'));
  const cLeg = loadCore();
  const inspLeg = cLeg.rkInspectBackupJson(legacyRaw);
  assert.equal(inspLeg.version, 1);
  cLeg.rkApplyBackupImport(inspLeg, 'replace');
  for (const yr of legacyExp.years) {
    cLeg.S = cLeg.ALL.data[yr];
    cLeg.ALL.year = yr;
    assert.equal(cLeg.calc().end, legacyExp.byYear[String(yr)].saldoAkhirDesember, 'selisih calc().end v1 tahun ' + yr + ' wajib Rp 0');
    assert.ok(cLeg.ALL.data[yr].cards.some((x) => x.id === 'legacy-main' && x.alias === 'Dompet Utama'));
  }
});

// ---------------------------------------------------------------------------
// Engine 6 — Smart Input & Parser Struk OCR Indonesia (12 Variasi Struk)
// ---------------------------------------------------------------------------
test('Engine 6: Smart Input multi/single/income/debt & 12 variasi Struk OCR Indonesia', () => {
  const c = loadCore();
  assert.equal(typeof c.rkParseQuickTxSingle, 'function');
  assert.equal(typeof c.rkParseQuickTxMulti, 'function');
  assert.equal(typeof c.rkParseIndoReceiptText, 'function');

  const m1 = c.rkParseQuickTxMulti('kopi 50k, susu 100k');
  assert.equal(m1.length, 2);
  assert.equal(m1[0].amt, 50000);
  assert.equal(m1[0].cat, 'Makanan');
  assert.equal(m1[1].amt, 100000);
  assert.equal(m1[1].cat, 'Makanan');

  const m2 = c.rkParseQuickTxMulti('Makan nasi dan ayam 35k');
  assert.equal(m2.length, 1);
  assert.equal(m2[0].amt, 35000);
  assert.equal(m2[0].cat, 'Makanan');

  const m3 = c.rkParseQuickTxMulti('roti 15rb terus teh 10rb sama mie 25k');
  assert.equal(m3.length, 3);
  assert.deepEqual(Array.from(m3, (x) => [x.cat, x.amt]), [['Makanan', 15000], ['Makanan', 10000], ['Makanan', 25000]]);

  const incDot = c.rkParseQuickTxSingle('Gaji bulanan 12.5jt');
  assert.equal(incDot.dir, '+');
  assert.equal(incDot.t, '+');
  assert.equal(incDot.cat, 'Gaji');
  assert.equal(incDot.amt, 12500000);

  const incComma = c.rkParseQuickTxSingle('Gaji bulanan 12,5jt');
  assert.equal(incComma.dir, '+');
  assert.equal(incComma.cat, 'Gaji');
  assert.equal(incComma.amt, 12500000);

  const debt = c.rkParseQuickTxSingle('Utang ke Budi 500rb');
  assert.equal(debt.dir, 'debt');
  assert.equal(debt.isDebt, true);
  assert.equal(debt.debtKind, 'utang');
  assert.equal(debt.debtName, 'Budi');
  assert.equal(debt.amt, 500000);

  const receipts = [
    {
      label: 'Alfamart tunai & kembalian',
      text: 'ALFAMART\nJL. RAYA BOGOR NO 12\nSUSU UHT 1L       18.500\nROTI TAWAR        15.000\nTOTAL             33.500\nTUNAI             50.000\nKEMBALIAN         16.500',
      total: 33500, merchant: 'Alfamart',
    },
    {
      label: 'Indomaret diskon/hemat',
      text: 'PT INDOMARCO PRISMATAMA\nINDOMARET POINT\nAIR MINERAL        6.000\nMIE INSTANT       14.000\nTOTAL DISKON       2.000\nTOTAL BELANJA     18.000\nANDA HEMAT         2.000',
      total: 18000, merchant: 'Indomaret',
    },
    {
      label: 'SPBU Pertamina BBM',
      text: 'SPBU PERTAMINA 34.12345\nPERTAMAX 10.0 L\nTOTAL BAYAR      129.500\nTUNAI            150.000\nKEMBALI           20.500',
      total: 129500, merchant: 'SPBU / BBM',
    },
    {
      label: 'Kafe PB1 & Service',
      text: 'SELAMAT DATANG\nKEDAI KOPI SENJA\nAMERICANO         28.000\nCROISSANT         22.000\nSUBTOTAL          50.000\nSERVICE            2.500\nPB1                5.250\nGRAND TOTAL       57.750',
      total: 57750, merchant: 'Kedai Kopi Senja',
    },
    {
      label: 'McDonald QRIS',
      text: "McDonald's Sarinah\nPaNas 1           45.000\nMcFlurry          15.000\nTOTAL             60.000\nQRIS              60.000",
      total: 60000, merchant: "McDonald's",
    },
    {
      label: 'Kopi Kenangan QRIS',
      text: 'KOPI KENANGAN\nES KOPI MANTAN    22.000\nTOTAL PEMBAYARAN  22.000\nQRIS BAYAR        22.000',
      total: 22000, merchant: 'Kopi Kenangan',
    },
    {
      label: 'Transfer m-BCA nominal + admin',
      text: 'm-BCA\nTRANSFER BERHASIL\nNOMINAL          250.000\nBIAYA ADMIN        2.500',
      total: 252500, merchant: 'm-BCA',
    },
    {
      label: 'Apotek Kimia Farma',
      text: 'APOTEK KIMIA FARMA\nPARACETAMOL       12.000\nVITAMIN C         38.000\nTOTAL             50.000\nTUNAI            100.000\nKEMBALIAN         50.000',
      total: 50000, merchant: 'Kimia Farma',
    },
    {
      label: 'Supermarket Hypermart',
      text: 'HYPERMART KARAWACI\nBERAS 5KG         74.500\nMINYAK 2L         36.000\nSUBTOTAL         110.500\nDISKON             5.500\nTOTAL BAYAR      105.000',
      total: 105000, merchant: 'Hypermart',
    },
    {
      label: 'OCR salah baca l dan O pada Rp l25.OOO',
      text: 'STRUK PEMBAYARAN\nWARUNG MAKAN BU SARI\nNPWP: 01.234.567.8-999.000\nT0TAL BAYAR  Rp l25.OOO',
      total: 125000, merchant: 'Warung Makan Bu Sari',
    },
    {
      label: 'OCR salah baca 84.5OO & Tunai',
      text: 'SUPER INDO\nTELUR 1KG         29.500\nAYAM 1KG          55.000\nTOTAL             84.5OO\nTUNAI            100.000\nKEMBALIAN         15.500',
      total: 84500, merchant: 'Superindo',
    },
    {
      label: 'Struk dengan alamat, NPWP, telepon & terima kasih',
      text: 'STRUK PEMBAYARAN\nTOKO BUKU PELITA\nJL. SUDIRMAN NO. 88\nTELP 021-5551234\nNPWP 02.345.678.9-011.000\nBUKU TULIS        45.000\nGRAND TOTAL       45.000\nTERIMA KASIH',
      total: 45000, merchant: 'Toko Buku Pelita',
    },
  ];

  let okTotal = 0;
  let okMerchant = 0;
  const failures = [];
  for (const r of receipts) {
    const res = c.rkParseIndoReceiptText(r.text);
    const tOk = res.total === r.total && res.amt === r.total;
    const mOk = String(res.merchant || '').toLowerCase() === r.merchant.toLowerCase();
    if (tOk) okTotal++;
    if (mOk) okMerchant++;
    if (!tOk || !mOk) failures.push({ label: r.label, exp: [r.merchant, r.total], got: [res.merchant, res.total, res.amt] });
  }
  assert.ok(okTotal >= 11, 'akurasi total OCR < 90%: ' + JSON.stringify(failures));
  assert.ok(okMerchant >= 11, 'akurasi merchant OCR < 90%: ' + JSON.stringify(failures));
  assert.equal(okTotal, 12, 'target 12/12 total OCR: ' + JSON.stringify(failures));
  assert.equal(okMerchant, 12, 'target 12/12 merchant OCR: ' + JSON.stringify(failures));
});
