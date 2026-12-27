/**
 * TDD Suite:
 * 1. Realization cutoff (rkIsTxRealized), 100% balance sync Desktop === APK === Total Saldo Kartu Aktif,
 *    proyeksi akhir tahun tetap menghitung transaksi masa depan, penanda Terjadwal, "Belum pilih kartu",
 *    dan aksi tautkan kartu 1-klik.
 * 2. Hapus Utang/Piutang bersih (rkDeleteDebtClean): 0 efek saldo kartu/total, 0 sisa riwayat,
 *    popup konfirmasi checkbox wajib (Desktop #rk-debt-del-modal & APK #m-sheet-debt-del).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('../helpers/core');
const { boot } = require('../schedule/ui.js');

test('Core: rkIsTxRealized memisahkan transaksi terealisasi vs terjadwal masa depan', () => {
  const c = loadCore();
  assert.equal(typeof c.rkIsTxRealized, 'function', 'rkIsTxRealized harus tersedia di js/core/util.js');
  assert.equal(c.rkIsTxRealized(null, '2026-12-26'), true);
  assert.equal(c.rkIsTxRealized({ d: '' }, '2026-12-26'), true);
  assert.equal(c.rkIsTxRealized({ d: '2026-12-25' }, '2026-12-26'), true);
  assert.equal(c.rkIsTxRealized({ d: '2026-12-26' }, '2026-12-26'), true);
  assert.equal(c.rkIsTxRealized({ d: '2026-12-27' }, '2026-12-26'), false);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-25' }, '2026-12-26'), false);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-25' }, '2027-01-25'), true);
});

test('Core: cardCurrentBal & rkUnifiedYearTotals hanya menghitung transaksi terealisasi (<= today)', () => {
  const c = loadCore();
  const cardA = { id: 'c_a', bankId: 'bca', alias: 'BCA', last4: '1111', bal: 10000000, active: true };
  const cardOff = { id: 'c_off', bankId: 'mandiri', alias: 'Lama', last4: '2222', bal: 5000000, active: false };
  c.ALL = {
    sv: 4,
    year: 2027,
    data: { 2027: { year: 2027, saldo: 10000000, startMonth: 0, cards: [cardA, cardOff], items: [], paid: {}, skip: {}, real: {}, adj: [] } },
    kas: { pr: { utama: { id: 'utama', name: 'Utama', link: true, tx: [] } } },
  };
  c.S = c.ALL.data[2027];
  const P = c.ALL.kas.pr.utama;
  P.tx = [
    { id: 't_past', d: '2027-01-05', t: '+', amt: 2000000, cat: 'Gaji', note: 'Gaji Jan', cardId: 'c_a' },
    { id: 't_exp', d: '2027-01-10', t: '-', amt: 500000, cat: 'Makanan', note: 'Makan', cardId: 'c_a' },
    { id: 't_fut', d: '2027-02-25', t: '+', amt: 7000000, cat: 'Gaji', note: 'Gaji Feb', cardId: 'c_a' },
    { id: 't_unlnk', d: '2027-01-03', t: '+', amt: 3000000, cat: 'Bonus', note: 'Tanpa kartu', cardId: '' },
    { id: 't_off', d: '2027-01-04', t: '+', amt: 1500000, cat: 'Gaji', note: 'Kartu nonaktif', cardId: 'c_off' },
  ];

  // Cutoff 2027-01-15: hanya t_past & t_exp yg terealisasi pada kartu aktif c_a
  assert.equal(c.cardCurrentBal(cardA, 2027, P, '2027-01-15'), 11500000);
  assert.equal(c.totalCardsCurrentBal([cardA, cardOff], 2027, P, true, '2027-01-15'), 11500000);
  const tot = c.rkUnifiedYearTotals(2027, P, '2027-01-15');
  assert.equal(tot.inc, 2000000, 'Total Pemasukan mengecualikan future, unlinked, dan kartu nonaktif');
  assert.equal(tot.out, 500000, 'Total Pengeluaran hanya menghitung tx terealisasi kartu aktif');

  // Saat tanggal mencapai 2027-02-25, t_fut otomatis terealisasi
  assert.equal(c.cardCurrentBal(cardA, 2027, P, '2027-02-25'), 18500000);
  const totFeb = c.rkUnifiedYearTotals(2027, P, '2027-02-25');
  assert.equal(totFeb.inc, 9000000);
});

test('UI Desktop & APK: Tahun 2027 dgn 11 gaji masa depan (bertaut & belum pilih kartu) paritas Rp 0 + proyeksi tetap akurat + bulk link', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click } = t;
  try {
    w.__today = '2026-12-26';
    w.switchYear(2027);
    w.S.startMonth = 0;
    w.S.smManual = true;
    w.S.items = [{ id: 'b27', name: 'Internet', price: 300000, n: 1, unit: 'bulan', start: '2027-01-15', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] }];
    w.S.paid = {};
    w.S.skip = {};
    w.S.real = {};
    const c1 = w.rkHydrateCard({ id: 'c_27_a', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1703', bal: 10000000, active: true }, 0);
    const c2 = w.rkHydrateCard({ id: 'c_27_b', bankId: 'mandiri', tierId: 'mandiri-gold', alias: 'Mandiri', last4: '4820', bal: 5000000, active: true }, 1);
    w.S.cards = [c1, c2];
    const P = w.kasLinked();
    P.tx = [];
    // 6 gaji bertaut kartu + 5 gaji belum pilih kartu (semua masa depan 2027)
    for (let m = 1; m <= 11; m++) {
      const mm = String(m).padStart(2, '0');
      P.tx.push({
        id: 'sal_27_' + mm,
        d: '2027-' + mm + '-25',
        t: '+',
        amt: 5000000,
        cat: 'Gaji',
        note: 'Gaji ' + mm + '/2027',
        cardId: m <= 6 ? 'c_27_a' : (m === 11 ? 'c_hilang' : ''),
      });
    }
    w.save();
    w.rkSyncV2StoresFromState('test');
    w.setShellMode('browser');
    w.renderAll();

    // Sebelum 2027 tiba: saldo realtime = saldo awal kartu aktif = 15.000.000, Pemasukan = 0
    assert.equal(w.kasBal(P).bal, 15000000, 'kasBal tidak menghitung gaji masa depan');
    const deskHeroTxt = $('rincian-saldo-now').textContent.trim();
    assert.equal(deskHeroTxt, 'Rp 15.000.000', 'Hero Desktop === Total Kartu Aktif');

    // Proyeksi akhir Des 2027 tetap menghitung 11 x 5.000.000 - 12 x 300.000 = 15.000.000 + 55.000.000 - 3.600.000 = 66.400.000
    assert.equal(w.calc().end, 66400000, 'calc().end tetap menghitung semua transaksi masa depan');

    // Ganti ke APK -> paritas saldo Rp 0 & Total Pemasukan Rp 0
    w.setShellMode('mobile-app');
    w.renderAll();
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 15.000.000', 'Hero APK === Hero Desktop');
    assert.equal($('m-hs-inc-yr').textContent.trim(), 'Rp 0', 'Total Pemasukan APK tidak menghitung gaji masa depan');

    // Ada 5 transaksi belum ditautkan ke kartu
    assert.equal(typeof w.rkGetUnlinkedYearTxs, 'function', 'rkGetUnlinkedYearTxs tersedia');
    assert.equal(w.rkGetUnlinkedYearTxs(2027, P).length, 5, '5 transaksi belum pilih kartu terdeteksi');

    // Cek teks "Belum pilih kartu" & lencana "Terjadwal" tampil di Riwayat APK
    w.rkProtoApkKas.openAllHistoryOverlay();
    const histTxt = $('m-kas-hist-list').textContent;
    assert.ok(histTxt.includes('Terjadwal'), 'Riwayat menampilkan lencana Terjadwal');
    assert.ok(histTxt.includes('Belum pilih kartu'), 'Riwayat menampilkan Belum pilih kartu');
    assert.ok(!histTxt.includes('Kartu tidak tersedia'), 'Tidak ada lagi teks buntu Kartu tidak tersedia');
    w.rkProtoApkKas.closeAllHistoryOverlay();

    // Tautkan semua 5 transaksi ke c_27_a via helper 1-klik
    assert.equal(typeof w.rkLinkUnlinkedTxsToCard, 'function', 'rkLinkUnlinkedTxsToCard tersedia');
    w.rkLinkUnlinkedTxsToCard('c_27_a', 2027);
    assert.equal(w.rkGetUnlinkedYearTxs(2027, P).length, 0, '0 transaksi yatim tersisa setelah ditautkan');

    // Saat hari maju ke 2027-02-01, gaji Jan (5jt) otomatis masuk saldo c_27_a & Home
    w.__today = '2027-02-01';
    w.renderAll();
    assert.equal(w.cardCurrentBal(c1, 2027, P), 15000000);
    assert.equal(w.kasBal(P).bal, 20000000);
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 20.000.000');
    assert.equal($('m-hs-inc-yr').textContent.trim(), 'Rp 5.000.000');

    // Saat hari maju ke 2027-12-31, seluruh 11 gaji (55jt) otomatis masuk saldo c_27_a & Home
    w.__today = '2027-12-31';
    w.renderAll();
    assert.equal(w.cardCurrentBal(c1, 2027, P), 65000000);
    assert.equal(w.kasBal(P).bal, 70000000);
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 70.000.000');
    w.setShellMode('browser');
    w.renderAll();
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 70.000.000');
  } finally {
    w.close();
  }
});

test('Hapus Utang/Piutang (Desktop & APK): popup checkbox wajib, 0 efek saldo kartu/total, 0 sisa history, undo aman', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire } = t;
  try {
    w.__today = '2026-12-26';
    w.switchYear(2026);
    w.S.startMonth = 11;
    w.S.smManual = true;
    w.S.items = [];
    w.S.paid = {};
    w.S.skip = {};
    const c1 = w.rkHydrateCard({ id: 'c_d1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '1111', bal: 10000000, active: true }, 0);
    const c2 = w.rkHydrateCard({ id: 'c_d2', bankId: 'mandiri', tierId: 'mandiri-gold', alias: 'Mandiri', last4: '2222', bal: 4000000, active: true }, 1);
    w.S.cards = [c1, c2];
    const P = w.kasLinked();
    P.tx = [
      { id: 'u_1', d: '2026-12-10', t: '+', amt: 1000000, cat: 'Utang', note: 'Budi utang', debt: true, debtKind: 'utang', debtName: 'Budi', cardId: 'c_d1' },
      { id: 'u_2', d: '2026-12-15', t: '-', amt: 300000, cat: 'Bayar Utang', note: 'Cicil Budi', debt: true, debtKind: 'bayar-utang', debtName: 'Budi', cardId: 'c_d2' },
      { id: 'u_fut', d: '2026-12-30', t: '-', amt: 200000, cat: 'Bayar Utang', note: 'Rencana cicil Budi', debt: true, debtKind: 'bayar-utang', debtName: 'Budi', cardId: 'c_d1' },
      { id: 'p_1', d: '2026-12-12', t: '-', amt: 500000, cat: 'Piutang', note: 'Rina pinjam', debt: true, debtKind: 'piutang', debtName: 'Rina', cardId: 'c_d1' },
      { id: 'p_2', d: '2026-12-18', t: '+', amt: 100000, cat: 'Terima Piutang', note: 'Rina cicil', debt: true, debtKind: 'bayar-piutang', debtName: 'Rina', cardId: 'c_d1' },
      { id: 'keep_1', d: '2026-12-20', t: '-', amt: 75000, cat: 'Makanan', note: 'Bakso Tetap Ada', cardId: 'c_d1' },
    ];
    w.save();
    w.rkSyncV2StoresFromState('test');
    w.setShellMode('browser');
    w.renderAll();

    const balC1Before = w.cardCurrentBal(w.S.cards[0], 2026, P);
    const balC2Before = w.cardCurrentBal(w.S.cards[1], 2026, P);
    const totalBefore = w.kasBal(P).bal;

    // Desktop: klik Hapus pada utang Budi -> popup muncul, Simpan disabled sampai checkbox dicentang
    w.tab('kas');
    const delDeskBtn = w.document.querySelector('#debt-list [data-debt-del="Budi"][data-ddir="u"]');
    assert.ok(delDeskBtn, 'Tombol Hapus utang Budi harus ada di Desktop #debt-list');
    click(delDeskBtn);
    const dModal = $('rk-debt-del-modal');
    assert.ok(dModal && !dModal.hidden, 'Popup konfirmasi hapus utang Desktop terbuka');
    assert.equal($('rk-ddel-chk').checked, false, 'Checkbox wajib default unchecked');
    assert.equal($('rk-ddel-save').disabled, true, 'Tombol Simpan disabled saat checkbox belum dicentang');
    $('rk-ddel-chk').checked = true;
    fire($('rk-ddel-chk'), 'change');
    assert.equal($('rk-ddel-save').disabled, false, 'Tombol Simpan aktif setelah checkbox dicentang');
    click($('rk-ddel-save'));
    assert.equal(dModal.hidden, true, 'Popup tertutup setelah Simpan');

    // Invarian Rp 0 selisih & 0 baris Budi tersisa
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), balC1Before, 'Saldo BCA tidak berubah Rp 1 pun');
    assert.equal(w.cardCurrentBal(w.S.cards[1], 2026, P), balC2Before, 'Saldo Mandiri tidak berubah Rp 1 pun');
    assert.equal(w.kasBal(P).bal, totalBefore, 'Saldo total Home tidak berubah Rp 1 pun');
    assert.equal(P.tx.some((x) => x.debt && x.debtName === 'Budi'), false, '0 baris transaksi Budi tersisa');
    assert.equal(P.tx.some((x) => x.id === 'keep_1'), true, 'Transaksi unrelated tetap utuh');

    // APK: klik Hapus pada piutang Rina -> bottom sheet muncul, Simpan disabled sampai checkbox dicentang
    w.setShellMode('mobile-app');
    w.switchMobileTab('kas');
    w.renderAll();
    const delMobBtn = w.document.querySelector('#m-debt-list [data-mdebt-del="Rina"][data-mdir="p"]');
    assert.ok(delMobBtn, 'Tombol Hapus piutang Rina harus ada di APK #m-debt-list');
    click(delMobBtn);
    const mSheet = $('m-sheet-debt-del');
    assert.ok(mSheet && mSheet.classList.contains('open'), 'Bottom sheet konfirmasi hapus piutang APK terbuka');
    assert.equal($('m-ddel-chk').checked, false);
    assert.equal($('m-ddel-save').disabled, true);
    $('m-ddel-chk').checked = true;
    fire($('m-ddel-chk'), 'change');
    assert.equal($('m-ddel-save').disabled, false);
    click($('m-ddel-save'));
    assert.equal(mSheet.classList.contains('open'), false);

    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), balC1Before, 'APK: Saldo BCA tetap Rp 0 selisih');
    assert.equal(w.cardCurrentBal(w.S.cards[1], 2026, P), balC2Before, 'APK: Saldo Mandiri tetap Rp 0 selisih');
    assert.equal(w.kasBal(P).bal, totalBefore, 'APK: Saldo total Home tetap Rp 0 selisih');
    assert.equal(P.tx.some((x) => x.debt && x.debtName === 'Rina'), false, '0 baris transaksi Rina tersisa');
    assert.equal(P.tx.some((x) => x.id === 'keep_1'), true, 'Transaksi unrelated tetap utuh');
  } finally {
    w.close();
  }
});

test('Invarian saldo tunggal: paid bill tanpa realTx (kasDerived) === Home Desktop === Home APK === Total Saldo Kartu Aktif', async () => {
  const t = boot();
  await t.ready();
  const { w, $ } = t;
  try {
    w.__today = '2026-12-27';
    w.switchYear(2026);
    w.S.startMonth = 0;
    w.S.smManual = true;
    w.S.items = [
      { id: 'bill_dec', name: 'Cicilan Besar', price: 4060500, n: 1, unit: 'bulan', start: '2026-12-10', end: '', cnt: 1, cat: 'Tagihan rutin', ch: [] },
    ];
    w.S.paid = { 'bill_dec|2026-12-10': 1 };
    w.S.skip = {};
    w.S.real = {};
    const cMain = w.rkHydrateCard({ id: 'legacy-main', bankId: 'tunai', alias: 'Dompet Utama', last4: '', bal: 5000000, active: true }, 0);
    w.S.cards = [cMain];
    w.S.saldo = 5000000;
    const P = w.kasLinked();
    P.tx = [
      { id: 'tx_in', d: '2026-12-05', t: '+', amt: 1000000, cat: 'Bonus', note: 'Bonus Des', cardId: 'legacy-main' },
      { id: 'tx_out', d: '2026-12-15', t: '-', amt: 332275, cat: 'Makanan', note: 'Belanja', cardId: 'legacy-main' },
      { id: 'tx_orphan', d: '2026-12-16', t: '-', amt: 200000, cat: 'Lainnya', note: 'Orphan', cardId: '' },
      { id: 'tx_fut', d: '2026-12-30', t: '-', amt: 500000, cat: 'Lainnya', note: 'Masa depan', cardId: 'legacy-main' },
    ];
    w.save();
    w.rkSyncV2StoresFromState('test');
    w.setShellMode('browser');
    w.renderAll();

    // 5.000.000 + 1.000.000 - 332.275 - 4.060.500 = 1.607.225 (orphan & future dikecualikan)
    const expected = 1607225;
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P, '2026-12-27'), expected, 'cardCurrentBal wajib memasukkan kasDerived (paid bill tanpa realTx)');
    assert.equal(w.totalCardsCurrentBal(w.S.cards, 2026, P, true, '2026-12-27'), expected, 'totalCardsCurrentBal wajib === 1.607.225');
    assert.equal(w.kasBal(P).bal, expected, 'kasBal.bal wajib === 1.607.225');
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 1.607.225', 'Hero Desktop === Rp 1.607.225');

    w.setShellMode('mobile-app');
    w.renderAll();
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 1.607.225', 'Hero APK === Rp 1.607.225');
  } finally {
    w.close();
  }
});
