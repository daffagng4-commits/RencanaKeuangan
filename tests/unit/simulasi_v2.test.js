/**
 * Uji Unit & Regresi TDD untuk Perbaikan 8 Poin:
 * - Item 7: Simulasi Desktop & APK (sv:4 multi-kartu, anti double-count transfer, saldo/stop/price/shift/in/out, SVG 0 NaN, apply aktif saja + undo)
 * - Regresi Item 1, 2, 3, 5, 6, 8
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function freshBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-27';
  const yr = (opts && opts.year) || 2027;
  w.ALL.data = {};
  w.ALL.data[yr] = {
    year: yr,
    saldo: 0,
    startMonth: (opts && opts.startMonth != null) ? opts.startMonth : 0,
    smManual: true,
    items: (opts && opts.items) || [],
    paid: (opts && opts.paid) || {},
    skip: {},
    real: {},
    adj: [],
    cards: (opts && opts.cards) || [
      w.rkHydrateCard({ id: 'c-bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '4821', active: true, bal: 3000000 }),
      w.rkHydrateCard({ id: 'c-tunai', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 2000000 }),
    ],
  };
  w.ALL.year = yr;
  w.S = w.ALL.data[yr];
  w.S.saldo = w.totalCardsInitialBal(w.S.cards, true);
  w.SIM = [];
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  if (typeof w.rkSyncV2StoresFromState === 'function') w.rkSyncV2StoresFromState('test-seed');
  if (opts && opts.shell === 'mobile-app') {
    w.setShellMode('mobile-app');
  }
  w.renderAll();
  return t;
}

test('Simulasi: simCalc sv:4 multi-kartu, abaikan transfer, dukung in/out/stop/price/shift/saldo tanpa mutasi state', async () => {
  const t = await freshBoot({
    items: [
      { id: 101, name: 'Internet', price: 375000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 102, name: 'Asuransi', price: 500000, n: 3, unit: 'bulan', start: '2027-01-15', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
    ],
    tx: [
      { id: 'tr-1', d: '2027-01-05', t: '-', amt: 400000, cat: 'Pindah Saldo', note: 'Transfer', transferId: 'tg1', transferDir: 'out', cardId: 'c-bca' },
      { id: 'tr-2', d: '2027-01-05', t: '+', amt: 400000, cat: 'Pindah Saldo', note: 'Transfer', transferId: 'tg1', transferDir: 'in', cardId: 'c-tunai' },
    ],
  });
  const { w, errs } = t;
  try {
    const snapS = JSON.stringify(w.S);
    const snapTx = JSON.stringify(w.kasLinked().tx);
    const base = w.calc();

    // Transfer tidak boleh double-count di calc()
    assert.equal(base.open, 5000000, 'saldo awal mengabaikan pasangan transfer');

    // in (bulan, sekali, n)
    const rInBln = w.simCalc([{ k: 'in', name: 'Gaji', amt: 1000000, m: 0, rep: 'bulan', n: 1 }]);
    assert.equal(rInBln.end - base.end, 12000000, 'in bulanan 12x');
    const rInBulanan = w.simCalc([{ k: 'in', name: 'Gaji', amt: 1000000, m: 0, rep: 'bulanan', n: 1 }]);
    assert.equal(rInBulanan.end - base.end, 12000000, 'in alias rep=bulanan dihitung sama dengan bulan');
    const rInOnce = w.simCalc([{ k: 'in', name: 'Bonus', amt: 500000, m: 2, rep: 'sekali', n: 1 }]);
    assert.equal(rInOnce.end - base.end, 500000, 'in sekali');
    const rInN = w.simCalc([{ k: 'in', name: 'Side', amt: 200000, m: 0, rep: 'n', n: 3 }]);
    assert.equal(rInN.end - base.end, 600000, 'in 3 kali');

    // out
    const rOutBln = w.simCalc([{ k: 'out', name: 'Cicilan', amt: 250000, m: 0, rep: 'bulan', n: 1 }]);
    assert.equal(rOutBln.end - base.end, -3000000, 'out bulanan 12x');

    // stop
    const rStop = w.simCalc([{ k: 'stop', id: 101, m: 6 }]);
    assert.equal(rStop.end - base.end, 6 * 375000, 'stop Internet mulai Jul hemat 6 bulan');

    // price
    const rPrice = w.simCalc([{ k: 'price', id: 101, m: 6, amt: 500000 }]);
    assert.equal(rPrice.end - base.end, -6 * 125000, 'price naik 125rb selama 6 bulan');

    // shift
    const rShift = w.simCalc([{ k: 'shift', id: 101, m: 0, from: '2027-01-10', to: '2027-02-10' }]);
    assert.equal(rShift.end - base.end, 375000, 'geser tagihan bulanan dari Jan ke Feb mengurangi 1 kejadian di tahun aktif');

    // saldo
    const rSaldo = w.simCalc([{ k: 'saldo', name: 'Saldo Awal', amt: 8000000, m: 0 }]);
    assert.equal(rSaldo.end - base.end, 3000000, 'ubah saldo awal dari 5jt ke 8jt menaikkan saldo akhir +3jt');

    // skenario off:true diabaikan oleh simCalc
    const rOff = w.simCalc([{ k: 'saldo', name: 'Nonaktif', amt: 1000000, m: 0, off: true }]);
    assert.equal(rOff.end, base.end, 'simCalc mengabaikan skenario off:true');

    // simDesc untuk saldo
    assert.match(w.simDesc({ k: 'saldo', amt: 8000000 }), /8\.000\.000/, 'simDesc mendukung mode saldo');

    // Zero mutation
    assert.equal(JSON.stringify(w.S), snapS, 'S tidak bermutasi oleh simCalc');
    assert.equal(JSON.stringify(w.kasLinked().tx), snapTx, 'KL.tx tidak bermutasi oleh simCalc');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Simulasi Desktop: #tab-sim form, SVG 0 NaN (sm=0 & sm=11), tanpa <b> mentah, apply aktif + undo + saldo sync', async () => {
  const t = await freshBoot({
    items: [
      { id: 101, name: 'Internet', price: 375000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ],
    tx: [
      { id: 'tr-1', d: '2027-01-05', t: '-', amt: 400000, cat: 'Pindah Saldo', note: 'Transfer', transferId: 'tg1', transferDir: 'out', cardId: 'c-bca' },
      { id: 'tr-2', d: '2027-01-05', t: '+', amt: 400000, cat: 'Pindah Saldo', note: 'Transfer', transferId: 'tg1', transferDir: 'in', cardId: 'c-tunai' },
    ],
  });
  const { w, $, fire, click, errs } = t;
  try {
    w.tab('sim');
    const dirOpts = [...$('sim-new-dir').options].map((o) => o.value);
    assert.deepEqual(dirOpts, ['1', '-1'], '#sim-new-dir menjaga opsi 1 dan -1');

    // Tambah skenario + masuk & - keluar
    $('sim-new-title').value = 'Bonus Tahunan';
    $('sim-new-dir').value = '1';
    $('sim-new-amt').value = '1500000';
    fire($('sim-new-amt'), 'input');
    fire($('sim-add-form'), 'submit');

    // Tambah skenario nonaktif (off: true)
    w.SIM.push({ k: 'out', name: 'Jangan Terapkan', amt: 2000000, m: 0, rep: 'bulan', n: 1, off: true });
    // Tambah skenario tanpa name untuk menguji tidak ada <b> mentah
    w.SIM.push({ k: 'stop', id: 101, m: 6 });
    w.renderSim();

    const listTxt = $('sim-scenarios-list').textContent;
    assert.ok(!/<b>|<\/b>/i.test(listTxt), 'daftar skenario tidak boleh menampilkan tag <b> mentah: ' + listTxt);

    // Cek SVG 0 NaN pada sm = 0
    assert.ok(!/NaN/.test($('svg-sim-chart').innerHTML), 'SVG Desktop bebas NaN (sm=0)');

    // Cek status hint deteksi defisit di bulan tengah meski saldo akhir positif
    w.SIM = [
      { k: 'out', name: 'Beban Feb', amt: 6000000, m: 1, rep: 'sekali', n: 1 },
      { k: 'in', name: 'Masuk Des', amt: 10000000, m: 11, rep: 'sekali', n: 1 },
    ];
    w.renderSim();
    assert.match($('sim-status-hint').textContent, /defisit|minus/i, 'status hint mendeteksi bulan defisit tengah meski saldo akhir positif');

    // Cek SVG 0 NaN pada tahun Desember saja (sm = 11)
    w.S.startMonth = 11;
    w.renderSim();
    assert.ok(!/NaN/.test($('svg-sim-chart').innerHTML), 'SVG Desktop bebas NaN (sm=11)');
    assert.ok($('svg-sim-chart').querySelector('path'), 'SVG Desktop tetap menggambar kurva pada sm=11');
    w.S.startMonth = 0;

    // Reset button
    assert.ok($('btn-clear-sim'), '#btn-clear-sim tersedia');
    click($('btn-clear-sim'));
    assert.equal(w.SIM.length, 0, '#btn-clear-sim mengosongkan SIM');

    // Apply hanya skenario aktif (in + out + saldo), simpan undo, transfer utuh
    w.SIM = [
      { k: 'in', name: 'Bonus', amt: 1000000, m: 2, rep: 'sekali', n: 1 },
      { k: 'out', name: 'Cicilan', amt: 200000, m: 0, rep: 'bulanan', n: 1 },
      { k: 'saldo', name: 'Saldo Awal Baru', amt: 6000000, m: 0 },
      { k: 'out', name: 'Skip Me', amt: 999999, m: 0, rep: 'sekali', n: 1, off: true },
    ];
    const txBefore = w.kasLinked().tx.filter((x) => x.transferId === 'tg1').length;
    w.renderSim();
    click($('btn-apply-sim'));

    assert.equal(w.SIM.length, 0, 'SIM kosong setelah apply');
    assert.equal(w.kasLinked().tx.filter((x) => x.transferId === 'tg1').length, txBefore, 'transfer leg tetap utuh');
    const bonusTx = w.kasLinked().tx.find((x) => x.name === 'Bonus' || x.note === 'Bonus');
    assert.ok(bonusTx && bonusTx.cardId, 'transaksi in baru punya name & cardId');
    const cicilanIt = w.S.items.find((it) => it.name === 'Cicilan');
    assert.ok(cicilanIt && cicilanIt.end === '2027-12-31', 'item out dari rep=bulanan punya end=2027-12-31');
    assert.ok(!w.S.items.some((it) => it.name === 'Skip Me'), 'skenario off:true tidak diterapkan');
    assert.equal(w.S.saldo, w.totalCardsInitialBal(w.S.cards, true), 'S.saldo sinkron dengan S.cards setelah apply saldo');
    assert.equal(w.S.saldo, 6000000, 'saldo awal baru 6jt diterapkan');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Simulasi APK: #m-tab-sim SVG 0 NaN (sm=0 & sm=11), toggle off tidak diterapkan, guard 0 aktif, badge #m-menu-cnt-sim', async () => {
  const t = await freshBoot({
    shell: 'mobile-app',
    items: [
      { id: 101, name: 'Internet', price: 375000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    w.switchMobileTab('sim');
    assert.ok($('m-sim-mode'), '#m-sim-mode tersedia di APK');
    w.SIM = [
      { k: 'out', name: 'Off Item', amt: 500000, m: 0, rep: 'sekali', n: 1, off: true },
    ];
    w.renderMobSim();
    assert.match($('m-menu-cnt-sim').textContent, /0 aktif/, 'badge menghitung skenario aktif saja');
    assert.ok(!/NaN/.test($('m-svg-sim-chart').innerHTML), 'SVG APK bebas NaN (sm=0)');

    // Klik Terapkan saat 0 aktif tidak boleh menerapkan Off Item
    const itemsBefore = w.S.items.length;
    click($('m-btn-apply-sim'));
    assert.equal(w.S.items.length, itemsBefore, 'APK apply mengabaikan skenario off:true');

    // sm=11 (1 baris Desember)
    w.S.startMonth = 11;
    w.renderMobSim();
    assert.ok(!/NaN/.test($('m-svg-sim-chart').innerHTML), 'SVG APK bebas NaN (sm=11)');
    assert.ok($('m-svg-sim-chart').querySelector('path'), 'SVG APK menggambar kurva pada sm=11');

    // Reset
    click($('m-btn-clear-sim'));
    assert.equal(w.SIM.length, 0, '#m-btn-clear-sim mengosongkan SIM');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Regresi Item 1, 2, 3, 5, 6, 8', async () => {
  // Desktop checks (Items 1, 2, 3, 6)
  const td = await freshBoot({
    items: [
      { id: 1, name: 'Netflix', price: 186000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 2, name: 'Spotify', price: 54990, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 3, name: 'BPJS', price: 150000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
      { id: 4, name: 'PLN', price: 300000, n: 1, unit: 'bulan', start: '2027-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ],
  });
  try {
    const { w, $, click } = td;
    // Item 1: #rk-debt-del-modal punya #rk-ddel-close
    w.rkOpenDebtDeleteModal({ name: 'Budi', dir: 'u', sisa: 50000 });
    const dMod = $('rk-debt-del-modal');
    assert.ok(dMod && !dMod.hidden, '#rk-debt-del-modal terbuka');
    assert.ok($('rk-ddel-close'), '#rk-ddel-close tersedia');
    click($('rk-ddel-close'));
    assert.equal(dMod.hidden, true, '#rk-ddel-close menutup modal');

    // Item 2: Daftar kosong -> pill hidden & empty CTA visible; Daftar terisi -> pill pendek tanpa "dari"
    w.ALL.data[2026] = {
      year: 2026, saldo: 0, startMonth: 0, smManual: true,
      items: [{ id: 9, name: 'Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] }],
      paid: {}, skip: {}, real: {}, adj: [], cards: [],
    };
    const origItems = w.S.items;
    w.S.items = [];
    w.renderAll();
    assert.equal($('btn-sync-prev-yr').hidden, true, 'Desktop pill tersembunyi saat S.items kosong');
    assert.ok(td.w.document.querySelector('.rk-desk-empty-cta'), 'Desktop empty CTA tampil saat kosong');
    w.S.items = origItems;
    w.renderAll();
    assert.equal($('btn-sync-prev-yr').hidden, false, 'Desktop pill tampil saat S.items terisi');
    assert.match($('btn-sync-prev-yr').textContent.trim(), /^↺ Sinkron 2026/, 'teks pill ringkas tanpa "dari"');
    assert.ok(!td.w.document.querySelector('.rk-desk-empty-cta'), 'empty CTA hilang saat S.items terisi');

    // Item 3: #p10-transfer-modal tanpa <input type="date">, memakai trigger + popover kustom terkunci S.year
    w.tab('kas');
    w.renderAll();
    click($('p10-btn-transfer'));
    const trfM = $('p10-transfer-modal');
    assert.equal(trfM.querySelectorAll('input[type="date"]').length, 0, '0 <input type="date"> di #p10-transfer-modal');
    assert.equal($('p10-trf-date').type, 'hidden', '#p10-trf-date bertipe hidden');
    assert.ok($('p10-trf-date-trigger'), '#p10-trf-date-trigger tersedia');
    click($('p10-trf-date-trigger'));
    assert.ok($('p10-trf-cal-popover').classList.contains('open'), 'popover kalender transfer terbuka');
    assert.match($('p10-trf-cal-popover').textContent, /2027/, 'kalender transfer terkunci di tahun aktif 2027');

    // Item 6: Kalender Tagihan Desktop memakai mini logo (.p6-cal-logo), 0 .p6-cal-dot di dalam .p6-cal-day
    w.tab('jadwal');
    w.renderAll();
    const calBtn = w.document.querySelector('[data-p6-sub="cal"]');
    if (calBtn) click(calBtn);
    const dayCell = w.document.querySelector('#p6-cal-pane .p6-cal-day[data-p6-day="2027-01-10"]');
    assert.ok(dayCell, 'sel 2027-01-10 ada di #p6-cal-pane');
    assert.equal(dayCell.querySelectorAll('.p6-cal-dot').length, 0, '0 .p6-cal-dot di dalam .p6-cal-day');
    assert.equal(dayCell.querySelectorAll('.p6-cal-logo').length, 3, 'maksimal 3 mini logo di sel tanggal');
    assert.equal(dayCell.querySelector('.p6-cal-logo-more').textContent.trim(), '+1', 'chip +1 untuk item ke-4');
  } finally {
    td.w.close();
  }

  // APK checks (Items 2, 5, 8)
  const tm = await freshBoot({
    shell: 'mobile-app',
    items: [],
  });
  try {
    const { w, $, click } = tm;
    // Item 2 APK: kosong -> #m-btn-sync-prev-yr hidden
    w.ALL.data[2026] = {
      year: 2026, saldo: 0, startMonth: 0, smManual: true,
      items: [{ id: 9, name: 'Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] }],
      paid: {}, skip: {}, real: {}, adj: [], cards: [],
    };
    w.renderAll();
    assert.equal($('m-btn-sync-prev-yr').hidden, true, 'APK pill tersembunyi saat S.items kosong');

    // Item 5 APK: #m-fs-transfer tanpa dropdown/preset Biaya Admin, input langsung #m-trf-fee-input
    if (typeof w.rkOpenApkTransfer === 'function') w.rkOpenApkTransfer();
    else if (w.rkProtoApkKas && typeof w.rkProtoApkKas.openTransferOverlay === 'function') w.rkProtoApkKas.openTransferOverlay();
    const trfHost = $('m-fs-transfer');
    assert.ok(trfHost, '#m-fs-transfer tersedia');
    assert.equal(trfHost.querySelector('#m-trf-fee-panel'), null, 'tidak ada #m-trf-fee-panel');
    assert.equal(trfHost.querySelectorAll('[data-trf-fee]').length, 0, 'tidak ada chip preset [data-trf-fee]');
    assert.equal(trfHost.querySelector('#m-trf-fee-custom'), null, 'tidak ada #m-trf-fee-custom');
    assert.ok(trfHost.querySelector('#m-trf-fee-input'), 'input langsung #m-trf-fee-input tersedia');
    if ($('m-trf-back')) click($('m-trf-back'));
    trfHost.classList.remove('is-open');

    // Item 8 APK: Atur Notif di #m-fs-notif tidak memanggil scrollIntoView & menjaga .mob-shell scrollTop = 0
    let scrollIntoViewCalls = 0;
    const notifCard = $('m-card-settings-notif');
    if (notifCard) {
      notifCard.scrollIntoView = function () { scrollIntoViewCalls++; };
    }
    const ms = w.document.querySelector('#mobile-app-shell .mob-shell');
    if (ms) ms.scrollTop = 120;
    click($('m-btn-notif'));
    const setBtn = $('m-fsn-settings-btn');
    assert.ok(setBtn, 'tombol #m-fsn-settings-btn tersedia di #m-fs-notif');
    click(setBtn);
    await new Promise((r) => setTimeout(r, 120));
    assert.equal(scrollIntoViewCalls, 0, 'Atur Notif tidak memanggil scrollIntoView');
    assert.equal(ms.scrollTop, 0, '.mob-shell scrollTop === 0 setelah Atur Notif');
    assert.ok(!$('m-fs-notif').classList.contains('is-open'), '#m-fs-notif tertutup');
    assert.ok($('m-tab-settings').classList.contains('active'), '#m-tab-settings aktif');
  } finally {
    tm.w.close();
  }
});

test('Regresi 7 perbaikan: #kas-range-popover rdp, Dilewati Desktop & APK, dropdown Simulasi Desktop, drag-scroll chips APK, picker modern Simulasi APK', async () => {
  // Desktop: Items 1, 3, 4
  const td = await freshBoot({
    today: '2026-12-27',
    year: 2027,
    items: [
      { id: 11, name: 'nowfoods', price: 150000, n: 1, unit: 'bulan', start: '2027-01-01', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
      { id: 12, name: 'Blackmores', price: 250000, n: 1, unit: 'bulan', start: '2027-01-01', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
    ],
  });
  try {
    const { w, $, click, fire, errs } = td;
    // Item 1: #kas-range-popover bergaya react-day-picker, auto-swap, reset, terkunci S.year
    w.tab('kas');
    w.renderAll();
    click($('kas-range-trigger'));
    const pop = $('kas-range-popover');
    assert.ok(pop && pop.classList.contains('open'), 'Item 1: #kas-range-popover terbuka');
    assert.ok(pop.querySelector('.rdp-root'), 'Item 1: wadah .rdp-root RDP v9 tersedia');
    assert.ok(pop.querySelector('.rdp-month_caption'), 'Item 1: .rdp-month_caption tersedia');
    assert.ok(pop.querySelector('.rdp-month_grid'), 'Item 1: .rdp-month_grid tersedia');
    assert.ok(pop.querySelector('.rdp-outside'), 'Item 1: showOutsideDays menampilkan sel .rdp-outside');
    assert.equal(pop.querySelector('.cal-presets-row'), null, 'Item 1: baris preset atas dihapus total');
    assert.equal(pop.querySelector('[data-preset-pop="all"]'), null, 'Item 1: pil Semua dihapus total');
    assert.ok(pop.querySelector('[data-krng-mon-sel]'), 'Item 1: dropdown bulan [data-krng-mon-sel] tersedia');
    assert.ok(pop.querySelector('[data-krng-reset]'), 'Item 1: tombol Reset tersedia');
    const doneBtn = pop.querySelector('[data-krng-done]');
    assert.ok(doneBtn && /Terapkan/i.test(doneBtn.textContent), 'Item 1: tombol Terapkan tersedia');
    assert.equal(pop.querySelector('[data-preset-pop="month"]'), null, 'Item 1: Bulan ini disembunyikan di luar tahun berjalan');
    assert.equal(pop.querySelector('[data-preset-pop="7d"]'), null, 'Item 1: 7 Hari disembunyikan di luar tahun berjalan');
    click(pop.querySelector('[data-krng-d="2027-01-18"]'));
    assert.ok(pop.querySelector('[data-krng-d="2027-01-18"]').classList.contains('rdp-range_start'), 'Item 1: klik pertama set .rdp-range_start');
    click(pop.querySelector('[data-krng-d="2027-01-10"]'));
    assert.equal(w.BR_STATE.kasDateFrom, '2027-01-10', 'Item 1: auto-swap tanggal mulai');
    assert.equal(w.BR_STATE.kasDateTo, '2027-01-18', 'Item 1: auto-swap tanggal akhir');
    assert.ok(pop.querySelector('[data-krng-d="2027-01-10"]').classList.contains('rdp-range_start'), 'Item 1: .rdp-range_start di 10 Jan');
    assert.ok(pop.querySelector('[data-krng-d="2027-01-14"]').classList.contains('rdp-range_middle'), 'Item 1: .rdp-range_middle di 14 Jan');
    assert.ok(pop.querySelector('[data-krng-d="2027-01-18"]').classList.contains('rdp-range_end'), 'Item 1: .rdp-range_end di 18 Jan');
    click(pop.querySelector('[data-krng-reset]'));
    assert.equal(w.BR_STATE.kasDateFrom, '', 'Item 1: Reset mengosongkan kasDateFrom');

    // Item 3: Desktop tagihan Dilewati di #p6-cal-pane
    w.S.skip['11|2027-01-01'] = 1;
    w.tab('jadwal');
    w.renderAll();
    const calBtn = w.document.querySelector('[data-p6-sub="cal"]');
    if (calBtn) click(calBtn);
    const cell1 = w.document.querySelector('#p6-cal-pane .p6-cal-day[data-p6-day="2027-01-01"]');
    assert.ok(cell1 && cell1.querySelector('.p6-cal-logo.is-skipped'), 'Item 3: mini logo .is-skipped di sel kalender');
    click(cell1);
    const skipDet = w.document.querySelector('#p6-cal-pane .p6-det-item.is-skipped');
    assert.ok(skipDet, 'Item 3: .p6-det-item.is-skipped di panel detail');
    assert.ok(skipDet.querySelector('.p6-det-skip-badge'), 'Item 3: badge .p6-det-skip-badge tampil');
    const unskipBtn = skipDet.querySelector('[data-p6-st="skip"]');
    assert.ok(unskipBtn && /Aktifkan Lagi/i.test(unskipBtn.textContent), 'Item 3: tombol Aktifkan Lagi tersedia');
    click(unskipBtn);
    assert.ok(!w.S.skip['11|2027-01-01'], 'Item 3: klik Aktifkan Lagi menghapus S.skip[key]');

    // Item 4: Desktop Simulasi dropdown #sim-new-item & #sim-new-month terisi + .mselect tersinkron
    w.tab('sim');
    w.renderSim();
    const modeSel = $('sim-new-mode');
    for (const md of ['stop', 'price']) {
      modeSel.value = md;
      fire(modeSel, 'change');
      const itSel = $('sim-new-item');
      const monSel = $('sim-new-month');
      assert.ok(itSel.options.length >= 2 && itSel.value !== '', 'Item 4 (' + md + '): #sim-new-item terisi & terpilih');
      assert.ok(monSel.options.length >= 1 && monSel.value !== '', 'Item 4 (' + md + '): #sim-new-month terisi & terpilih');
      const itWrap = w.document.querySelector('.mselect[data-select-for="sim-new-item"]');
      const monWrap = w.document.querySelector('.mselect[data-select-for="sim-new-month"]');
      assert.ok(itWrap && itWrap.querySelector('.mselect-val-text').textContent.trim().length > 0, 'Item 4 (' + md + '): .mselect item tersinkron');
      assert.ok(monWrap && monWrap.querySelector('.mselect-val-text').textContent.trim().length > 0, 'Item 4 (' + md + '): .mselect bulan tersinkron');
    }
    assert.equal(errs.length, 0, 'Desktop tanpa error JS: ' + errs.join('; '));
  } finally {
    td.w.close();
  }

  // APK: Items 5, 6, 7
  const tm = await freshBoot({
    shell: 'mobile-app',
    today: '2026-12-27',
    year: 2027,
    items: [
      { id: 21, name: 'nowfoods', price: 150000, n: 1, unit: 'bulan', start: '2027-01-01', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
      { id: 22, name: 'Blackmores', price: 250000, n: 1, unit: 'bulan', start: '2027-01-01', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
    ],
  });
  try {
    const { w, $, click, errs } = tm;
    // Item 5: APK #m-jad-v2 tetap menampilkan item Dilewati tanpa menambah totalAmt bulanan
    w.S.skip['21|2027-01-01'] = 1;
    w.switchMobileTab('jadwal');
    if (typeof w.renderApkJadwalV2 === 'function') w.renderApkJadwalV2();
    const jad = $('m-jad-v2');
    assert.ok(jad.querySelector('.m-jad-bcard.is-skipped[data-jcard="21|2027-01-01"]'), 'Item 5: kartu dilewati tampil di #m-jad-v2');
    const heroAmt = jad.querySelector('.m-jad-hero-amt').textContent.replace(/[^\d]/g, '');
    assert.equal(Number(heroAmt), 250000, 'Item 5: nominal item Dilewati tidak masuk total bulanan');
    const cell = jad.querySelector('.m-jad-day[data-jday="2027-01-01"]');
    assert.ok(cell && cell.querySelector('.m-jad-day-plus') && cell.querySelector('.m-jad-day-plus').textContent.trim() === '+1', 'Item 5: item aktif diprioritaskan + indikator +1 untuk item dilewati');

    // Item 6: APK #m-fsah-chips drag-scroll terpasang
    if (w.rkProtoApkKas && typeof w.rkProtoApkKas.openAllHistoryOverlay === 'function') w.rkProtoApkKas.openAllHistoryOverlay();
    const chips = $('m-fsah-chips');
    assert.ok(chips && chips.__rkHScrollBound === true, 'Item 6: #m-fsah-chips memiliki handler horizontal drag-scroll');

    // Item 7: APK Simulasi modern picker trigger & bottom sheet
    w.switchMobileTab('sim');
    const modeTrig = w.document.querySelector('#m-tab-sim .m-sim-pick-btn[data-msim-pick="m-sim-mode"]');
    assert.ok(modeTrig, 'Item 7: trigger modern .m-sim-pick-btn untuk #m-sim-mode tersedia');
    assert.ok($('m-sim-mode').classList.contains('m-sim-sel-native'), 'Item 7: select native disembunyikan lewat .m-sim-sel-native');
    click(modeTrig);
    const sh = $('m-sheet-sim-picker');
    assert.ok(sh && sh.classList.contains('open'), 'Item 7: bottom sheet #m-sheet-sim-picker terbuka');
    const stopOpt = sh.querySelector('.m-sim-sheet-opt[data-val="stop"]');
    assert.ok(stopOpt, 'Item 7: opsi stop tersedia di bottom sheet');
    click(stopOpt);
    assert.equal($('m-sim-mode').value, 'stop', 'Item 7: memilih opsi memperbarui #m-sim-mode.value');
    assert.match(modeTrig.textContent, /Hentikan Tagihan/, 'Item 7: label trigger ikut tersinkron');
    // Item 3 APK Tab Kartu: tidak ada "Total Saldo Kartu Aktif" / #m-kas-active-total, 4 tombol ikon tetap ada
    w.switchMobileTab('kas');
    const kPane = $('m-kas-pane-cards');
    assert.equal($('m-kas-active-total'), null, 'Item 3 APK: #m-kas-active-total dihapus');
    assert.ok(!/Total Saldo Kartu Aktif/i.test(kPane.textContent), 'Item 3 APK: teks Total Saldo Kartu Aktif dihapus');
    assert.equal(kPane.querySelectorAll('.m-kas-hero-ico').length, 4, 'Item 3 APK: 4 tombol ikon aksi tetap utuh');

    assert.equal(errs.length, 0, 'APK tanpa error JS: ' + errs.join('; '));
  } finally {
    tm.w.close();
  }
});
