/**
 * TDD Suite: Realisasi instan pembayaran tagihan, pindah saldo, & transaksi tahun mendatang (2027)
 * serta opsi "Jadwalkan saja (belum ubah saldo sekarang)" & aksi 1-klik "Terapkan ke Saldo".
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('../helpers/core');
const { boot } = require('../schedule/ui.js');

test('Core: rkIsTxRealized menganggap lunas tagihan, transfer, & realized:true sebagai terealisasi walau d > today', () => {
  const c = loadCore();
  const td = '2026-12-27';

  // Pembayaran tagihan eksplisit di tahun 2027
  assert.equal(c.rkIsTxRealized({ d: '2027-01-01', billItemId: 'nowfoods' }, td), true);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-01', scheduleKey: 'nowfoods|2027-01-01' }, td), true);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-01', billDateKey: '2027-01-01' }, td), true);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-01', protoPayKey: 'nowfoods|2027-01-01' }, td), true);

  // Pindah saldo & biaya admin di tahun 2027
  assert.equal(c.rkIsTxRealized({ d: '2027-01-02', isTransfer: true }, td), true);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-02', isTransferFee: true }, td), true);
  assert.equal(c.rkIsTxRealized({ d: '2027-01-02', transferGroupId: 'trf-abc' }, td), true);

  // Transaksi manual yang ditandai langsung terealisasi
  assert.equal(c.rkIsTxRealized({ d: '2027-01-01', t: '-', amt: 100000, realized: true }, td), true);

  // Transaksi terjadwal masa depan TANPA realized:true tetap false
  assert.equal(c.rkIsTxRealized({ d: '2027-02-25', t: '+', amt: 2000000 }, td), false);
});

test('Core: normKas mempertahankan realized:true & tidak menambah properti realized bila tidak diset', () => {
  const c = loadCore();
  const normalized = c.normKas({
    pr: {
      utama: {
        id: 'utama',
        name: 'Utama',
        saldo: 0,
        link: true,
        tx: [
          { id: 't1', d: '2027-01-01', t: '-', amt: 100000, cat: 'Makanan', note: 'Kopi', cardId: 'legacy-main', realized: true },
          { id: 't2', d: '2027-02-25', t: '+', amt: 2000000, cat: 'Bonus', note: 'Bonus Feb', cardId: 'legacy-main' },
          { id: 't3', d: '2027-01-05', t: '+', amt: 500000, cat: 'Gaji', note: 'Gaji', cardId: 'legacy-main', realized: false },
        ],
      },
    },
  });
  const txs = normalized.pr.utama.tx;
  assert.equal(txs[0].realized, true, 'realized:true wajib dipertahankan');
  assert.equal('realized' in txs[1], false, 'transaksi tanpa realized tidak boleh ditambah key realized');
  assert.equal('realized' in txs[2], false, 'realized:false tidak boleh disimpan sebagai properti');
});

test('Core: Backup v2 mempertahankan realized:true', () => {
  const c = loadCore();
  assert.ok(Array.isArray(c.RK_BACKUP_TX_EXTRAS), 'RK_BACKUP_TX_EXTRAS harus tersedia');
  assert.ok(c.RK_BACKUP_TX_EXTRAS.includes('realized'), 'RK_BACKUP_TX_EXTRAS wajib menyertakan realized');
});

function setup2027DompetUtama(w) {
  w.__today = '2026-12-27';
  w.switchYear(2027);
  w.S.startMonth = 0;
  w.S.smManual = true;
  w.S.items = [
    {
      id: 'nowfoods',
      name: 'Now Foods',
      price: 515000,
      n: 1,
      unit: 'bulan',
      start: '2027-01-01',
      end: '',
      cnt: 0,
      cat: 'Tagihan rutin',
      ch: [],
    },
  ];
  w.S.paid = {};
  w.S.skip = {};
  w.S.real = {};
  const dompetUtama = w.rkHydrateCard({
    id: 'legacy-main',
    bankId: 'cash',
    kind: 'cash',
    alias: 'Dompet Utama',
    last4: '',
    bal: 31000000,
    active: true,
  }, 0);
  const daffaUtama = w.rkHydrateCard({
    id: 'card-daffa-bca',
    bankId: 'bca',
    tierId: 'bca-gpn-platinum',
    alias: 'Daffa Utama',
    last4: '1703',
    bal: 0,
    active: true,
  }, 1);
  w.S.cards = [dompetUtama, daffaUtama];
  const P = w.kasLinked();
  P.tx = [];
  w.save();
  w.rkSyncV2StoresFromState('test-init');
  w.renderAll();
  return { P, dompetUtama, daffaUtama };
}

test('Desktop #p12-pay-modal: bayar Now Foods Rp 515.000 (2027-01-01) pakai Dompet Utama langsung sinkron Rp 30.485.000', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click } = t;
  try {
    const { P } = setup2027DompetUtama(w);
    w.setShellMode('browser');
    w.renderAll();

    w.p12OpenPayModal('nowfoods|2027-01-01', null, { fromTable: true, itemId: 'nowfoods' });
    const cardBtn = w.document.querySelector('#p12-pay-card-list [data-p12-cid="legacy-main"]');
    assert.ok(cardBtn, 'Tombol kartu Dompet Utama harus ada di modal bayar Desktop');
    if (cardBtn.getAttribute('aria-checked') !== 'true') click(cardBtn);
    click($('p12-pay-confirm'));

    const dompet = w.S.cards.find((c) => c.id === 'legacy-main');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 30485000);
    assert.equal(w.kasBal(P).bal, 30485000);
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 30.485.000');
    const tot = w.rkUnifiedYearTotals(2027, P, '2026-12-27');
    assert.equal(tot.out, 515000);

    w.setShellMode('mobile-app');
    w.renderAll();
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 30.485.000');
    assert.equal($('m-hs-out-yr').textContent.trim(), 'Rp 515.000');
  } finally {
    w.close();
  }
});

test('APK & Desktop E2E 2027: Bayar Now Foods, Keluar 100rb, Masuk 500rb, Jadwalkan +2jt -> Terapkan ke Saldo, Transfer 1jt, Bot parity', async () => {
  const t = boot();
  await t.ready();
  const { w, $, click } = t;
  try {
    const { P } = setup2027DompetUtama(w);

    // --- Scenario A: Bayar tagihan Now Foods via APK (#m-fs-bill) ---
    w.setShellMode('mobile-app');
    w.renderAll();
    w.MOB_STATE.chipCtx = { id: 'nowfoods', iso: '2027-01-01' };
    w.mobOpenSheet('m-sheet-chip');
    click($('m-fs-bill-card-trigger'));
    const billCardOpt = w.document.querySelector('#m-sheet-bill-cards [data-mfs-card="legacy-main"]');
    assert.ok(billCardOpt, 'Opsi Dompet Utama harus tersedia di #m-sheet-bill-cards');
    if (!billCardOpt.classList.contains('is-selected')) click(billCardOpt);
    click($('m-fs-bill-pay'));

    let dompet = w.S.cards.find((c) => c.id === 'legacy-main');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 30485000, 'Saldo Dompet Utama wajib langsung 30.485.000');
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 30.485.000', 'Hero APK wajib Rp 30.485.000');
    assert.equal($('m-hs-out-yr').textContent.trim(), 'Rp 515.000', 'Pengeluaran APK wajib Rp 515.000');
    // Buka kembali sheet Pilih Sumber Dana untuk memverifikasi saldo tampil 30.485.000
    w.MOB_STATE.chipCtx = { id: 'nowfoods', iso: '2027-02-01' };
    w.mobOpenSheet('m-sheet-chip');
    click($('m-fs-bill-card-trigger'));
    const billSheetHtml = $('m-sheet-bill-cards').textContent;
    assert.ok(billSheetHtml.includes('30.485.000'), 'Saldo Pilih Sumber Dana di sheet tagihan wajib menampilkan 30.485.000');
    if ($('m-sbc-close')) click($('m-sbc-close'));
    if ($('m-fs-bill-back')) click($('m-fs-bill-back'));

    // Check Desktop parity
    w.setShellMode('browser');
    w.renderAll();
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 30.485.000', 'Hero Desktop wajib Rp 30.485.000');
    assert.equal(w.kasBal(P).bal, 30485000);

    // --- Scenario B: Keluar 100.000 pada 2027-01-01 via APK #m-fs-catat DENGAN note kosong (opsional) ---
    w.setShellMode('mobile-app');
    w.renderAll();
    w.rkProtoApkKas.openCatatOverlay();
    assert.equal($('m-kas-sched-wrap'), null, 'Kotak #m-kas-sched-wrap sudah dihapus dari APK');
    assert.equal($('m-kas-sched-only'), null, 'Checkbox #m-kas-sched-only sudah dihapus dari APK');
    assert.equal($('m-kas-note').hasAttribute('required'), false, '#m-kas-note tidak boleh memiliki atribut required');

    const mDate = $('m-kas-date');
    mDate.value = '2027-01-01';
    mDate.dispatchEvent(new w.Event('change', { bubbles: true }));
    const mCardRadio = w.document.querySelector('#m-kas-source-card input[value="legacy-main"]');
    assert.ok(mCardRadio, 'Kartu legacy-main harus ada di #m-kas-source-card');
    mCardRadio.checked = true;
    mCardRadio.dispatchEvent(new w.Event('change', { bubbles: true }));
    w.document.querySelector('#m-kas-form [data-mktype="-"]').click();
    $('m-kas-amt').value = '100.000';
    $('m-kas-amt').dispatchEvent(new w.Event('input', { bubbles: true }));
    $('m-kas-note').value = '';
    $('m-kas-note').dispatchEvent(new w.Event('input', { bubbles: true }));
    $('m-kas-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));

    assert.equal(w.document.querySelector('#m-fs-catat .is-fsc-shaking, #m-fs-catat .is-fsc-invalid'), null, 'Tidak boleh ada shake/invalid saat note kosong');
    const outTx = P.tx.find((x) => x.t === '-' && x.amt === 100000 && !x.billItemId);
    assert.ok(outTx, 'Transaksi keluar Rp 100.000 dengan note kosong wajib tersimpan');
    assert.equal(outTx.note, '', 'note kosong tersimpan sebagai ""');
    assert.equal(outTx.cardId, 'legacy-main');
    assert.equal(outTx.realized, true, 'Transaksi 2027 default wajib realized:true');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 30385000);
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 30.385.000');

    // --- Scenario C: Masuk 500.000 pada 2027-01-01 via Desktop #kas-form (tanpa checkbox jadwalkan) ---
    w.setShellMode('browser');
    w.renderAll();
    assert.equal($('p13-kas-sched-wrap'), null, 'Kotak #p13-kas-sched-wrap sudah dihapus dari Desktop');
    assert.equal($('p13-kas-sched-only'), null, 'Checkbox #p13-kas-sched-only sudah dihapus dari Desktop');

    w.BR_STATE.kasDate = '2027-01-01';
    click(w.document.querySelector('#kas-form [data-kas-type="in"]'));
    click(w.document.querySelector('#p13-kas-card-picker [data-p13-kas-cid="legacy-main"]'));
    w.setRpVal('kas-amount', 500000);
    $('kas-note').value = 'Refund belanja';
    $('kas-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));

    const inTx = P.tx.find((x) => x.note === 'Refund belanja');
    assert.ok(inTx, 'Transaksi Refund belanja wajib tersimpan');
    assert.equal(inTx.cardId, 'legacy-main');
    assert.equal(inTx.realized, true, 'Transaksi masuk 2027 default wajib realized:true');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 30885000);
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 30.885.000');

    // --- Scenario D: Transaksi Terjadwal lama (tanpa realized:true) -> 1-klik "Terapkan ke Saldo" ---
    const schedTx = { id: 'sched_bonus_feb', d: '2027-02-25', t: '+', amt: 2000000, cat: 'Bonus', note: 'Bonus Feb', cardId: 'legacy-main' };
    P.tx.push(schedTx);
    w.save();
    w.renderAll();

    assert.equal(w.rkIsTxRealized(schedTx, '2026-12-27'), false);
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 30885000, 'Saldo tetap 30.885.000 sebelum diterapkan');
    assert.equal($('rincian-saldo-now').textContent.trim(), 'Rp 30.885.000');

    // Verifikasi tombol 1-klik "Terapkan ke Saldo" muncul di Riwayat Desktop & APK
    const deskRealizeBtn = w.document.querySelector('#kas-history-list [data-tx-realize="' + schedTx.id + '"]');
    assert.ok(deskRealizeBtn, 'Tombol Terapkan ke Saldo harus muncul di Riwayat Desktop');

    w.setShellMode('mobile-app');
    w.renderAll();
    w.rkProtoApkKas.openAllHistoryOverlay();
    const apkRealizeBtn = w.document.querySelector('#m-kas-hist-list [data-tx-realize="' + schedTx.id + '"]');
    assert.ok(apkRealizeBtn, 'Tombol Terapkan ke Saldo harus muncul di Riwayat APK');
    click(apkRealizeBtn);

    assert.equal(schedTx.realized, true, 'Setelah klik Terapkan ke Saldo, realized wajib true');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 32885000);
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 32.885.000');
    assert.equal(w.document.querySelector('#m-kas-hist-list [data-tx-realize="' + schedTx.id + '"]'), null, 'Tombol Terapkan ke Saldo harus hilang setelah diterapkan');
    w.rkProtoApkKas.closeAllHistoryOverlay();

    // --- Scenario E: Pindah Saldo 1.000.000 dari Dompet Utama ke Daffa Utama di tahun 2027 ---
    const trfRes = w.rkExecuteTransfer({
      year: 2027,
      fromCardId: 'legacy-main',
      toCardId: 'card-daffa-bca',
      amount: 1000000,
      adminFee: 0,
      date: '2027-01-02',
      note: 'Top up BCA',
    });
    assert.equal(trfRes.ok, true, 'Pindah saldo wajib berhasil');
    dompet = w.S.cards.find((c) => c.id === 'legacy-main');
    const daffa = w.S.cards.find((c) => c.id === 'card-daffa-bca');
    assert.equal(w.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 31885000);
    assert.equal(w.cardCurrentBal(daffa, 2027, P, '2026-12-27'), 1000000);
    assert.equal($('m-rincian-saldo').textContent.trim(), 'Rp 32.885.000', 'Transfer tidak boleh double-count total');
    const totals = w.rkUnifiedYearTotals(2027, P, '2026-12-27');
    assert.equal(totals.inc, 2500000);
    assert.equal(totals.out, 615000);

    // --- Scenario F: Bot core.mjs parity ---
    const bot = await import('../../bot/core.mjs');
    bot.setS(w.ALL, w.S);
    assert.equal(bot.cardCurrentBal(dompet, 2027, P, '2026-12-27'), 31885000);
    assert.equal(bot.cardCurrentBal(daffa, 2027, P, '2026-12-27'), 1000000);
    assert.equal(bot.totalCardsCurrentBal(w.S.cards, 2027, P, true, '2026-12-27'), 32885000);

    // --- Scenario G: Tombol Scan Struk punya aksen emerald/teal terpisah dari keypad & Mic ---
    const fsNode = require('node:fs');
    const pathNode = require('node:path');
    const v2Css = fsNode.readFileSync(pathNode.join(__dirname, '..', '..', 'css', 'v2-ui.css'), 'utf8');
    assert.ok(v2Css.includes('#m-fsc-btn-scan'), 'CSS #m-fsc-btn-scan harus tersedia');
    assert.ok(v2Css.includes('#ECFDF5') && v2Css.includes('#A7F3D0') && v2Css.includes('#059669'), 'Light mode Scan Struk wajib emerald/teal (#ECFDF5/#A7F3D0/#059669)');
    assert.ok(v2Css.includes('rgba(16, 185, 129, 0.16)') && v2Css.includes('#34D399'), 'Dark mode Scan Struk wajib emerald/teal translucent');
    const scanBtnEl = $('m-fsc-btn-scan');
    assert.ok(scanBtnEl && !scanBtnEl.classList.contains('is-voice'), '#m-fsc-btn-scan tidak boleh memakai kelas .is-voice');
  } finally {
    w.close();
  }
});
