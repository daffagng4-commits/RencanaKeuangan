/**
 * Uji Unit & Integrasi TDD untuk:
 * 1. Zero Login Flash saat boot (sync.js + v2-runtime.js)
 * 2a. Header tanpa tanggal tahun berjalan pada profil tahun lain
 * 2b-A & 2b-B. Rollover hari tahun baru (popup buat profil vs banner pindah)
 * 2c. Bawa & sinkron tagihan terjadwal lintas tahun (siklus presisi, konflik default biarkan curYear)
 * 2d. Hapus tahun sebelumnya aman + sembunyikan sinkron + restoreSnap memulihkan
 * 2e. Bawa daftar kartu & edit saldo awal (default = saldo terkini prevYear)
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');
const { loadCore } = require('../helpers/core.js');

async function freshBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-27';
  if (!w.ALL.data[2026]) {
    w.ALL.data[2026] = { year: 2026, saldo: 0, startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [], cards: [] };
  }
  w.ALL.year = 2026;
  w.S = w.ALL.data[2026];
  Object.keys(w.ALL.data).forEach((k) => {
    if (+k !== 2026) delete w.ALL.data[k];
  });
  w.S.startMonth = 0;
  w.S.smManual = true;
  w.S.items = (opts && opts.items) || [];
  w.S.paid = (opts && opts.paid) || {};
  w.S.skip = {};
  w.S.real = {};
  w.S.cards = (opts && opts.cards) || [];
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  if (opts && opts.shell === 'mobile-app') {
    w.setShellMode('mobile-app');
  }
  w.renderAll();
  return t;
}

test('Poin 1: Zero Login Flash saat boot awal (sb-*-auth-token + sbSessionResolved)', async () => {
  const t = await freshBoot({ today: '2026-12-27' });
  const { w, $, errs } = t;
  try {
    assert.equal(typeof w.rkHasStoredSupabaseSession, 'function', 'rkHasStoredSupabaseSession wajib tersedia');
    assert.equal(typeof w.rkIsAuthSessionResolved, 'function', 'rkIsAuthSessionResolved wajib tersedia');

    // Kosong -> false
    assert.equal(w.rkHasStoredSupabaseSession(), false, 'localStorage kosong -> false');

    // JSON korup -> false tanpa melempar error
    w.localStorage.setItem('sb-testproj-auth-token', '{bad json');
    assert.equal(w.rkHasStoredSupabaseSession(), false, 'JSON korup -> false');

    // Token tanpa access_token maupun refresh_token -> false
    w.localStorage.setItem('sb-testproj-auth-token', JSON.stringify({ user: { id: 'u1' } }));
    assert.equal(w.rkHasStoredSupabaseSession(), false, 'objek tanpa token -> false');

    // Simulasi cloud aktif
    w.SB_URL = 'https://testproj.supabase.co';
    w.SB_KEY = 'anon-key-test';
    w.supabase = { createClient: () => ({ auth: { signOut: () => Promise.resolve({}) } }) };
    w.sbUser = null;

    // Tanpa token valid & belum resolved -> langsung p2-logged-out (zero dashboard flash)
    w.localStorage.removeItem('sb-testproj-auth-token');
    w.rkSetAuthSessionResolved(false);
    w.syncDesktopAuthGate();
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), true, 'tanpa token di cloud harus langsung p2-logged-out');
    assert.equal($('p2-auth-desktop').hidden, false, '#p2-auth-desktop harus tampil');

    // Ada token valid & belum resolved -> JANGAN pasang p2-logged-out (zero login flash)
    w.localStorage.setItem('sb-testproj-auth-token', JSON.stringify({ access_token: 'abc.def.ghi', refresh_token: 'ref-1' }));
    assert.equal(w.rkHasStoredSupabaseSession(), true, 'token valid terdeteksi');
    w.rkSetAuthSessionResolved(false);
    w.syncDesktopAuthGate();
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), false, 'token ada + belum resolved -> p2-logged-out tidak aktif');
    assert.equal($('p2-auth-desktop').hidden, true, '#p2-auth-desktop ditahan tersembunyi');

    // Begitu getSession selesai dengan null -> p2-logged-out aktif
    w.rkSetAuthSessionResolved(true);
    w.syncDesktopAuthGate();
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), true, 'resolved dengan null -> p2-logged-out aktif');
    assert.equal($('p2-auth-desktop').hidden, false, '#p2-auth-desktop tampil saat sesi tidak valid');

    // Logout membersihkan token & langsung tampilkan layar login
    w.localStorage.setItem('sb-testproj-auth-token', JSON.stringify({ access_token: 'tok-logout' }));
    w.sbUser = { id: 'u1', email: 'u1@test.com' };
    w.sb = { auth: { signOut: () => Promise.resolve({}) } };
    await w.rkSignOut();
    assert.equal(w.rkHasStoredSupabaseSession(), false, 'rkSignOut menghapus sb-*-auth-token');
    assert.equal(w.rkIsAuthSessionResolved(), true, 'rkSignOut menjaga resolved = true');
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), true, 'rkSignOut langsung menampilkan login gate');

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Poin 2a: Header tidak menampilkan tanggal tahun berjalan saat profil aktif bukan tahun berjalan', async () => {
  const t = await freshBoot({ today: '2026-12-27' });
  const { w, $, errs } = t;
  try {
    // Saat tahun aktif === 2026 (tahun berjalan), .rk-date tampil normal
    assert.ok($('rk-head').querySelector('.rk-date'), 'profil 2026 wajib menampilkan .rk-date');
    assert.match($('rk-head').textContent, /2026/, 'profil 2026 menampilkan 2026');

    // Saat pindah ke profil 2027 (tahun bukan berjalan), tanggal 2026 wajib hilang
    w.ALL.data[2027] = { year: 2027, saldo: 0, startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [], cards: [] };
    w.switchYear(2027);
    w.renderAll();
    const headTxt = $('rk-head').textContent || '';
    assert.equal($('rk-head').querySelector('.rk-date'), null, 'Desktop profil 2027 tidak boleh memiliki .rk-date');
    assert.equal(headTxt.includes('2026'), false, 'Desktop header 2027 tidak boleh memuat tanggal tahun 2026: ' + headTxt);
    assert.ok(headTxt.includes('2027'), 'Desktop header 2027 harus memuat konteks tahun 2027');

    // Mode APK
    w.setShellMode('mobile-app');
    w.renderAll();
    const apkTopTxt = ($('mobile-app-shell').querySelector('.hdr-inner') || {}).textContent || '';
    assert.equal(apkTopTxt.includes('2026'), false, 'APK header 2027 tidak boleh memuat tahun 2026: ' + apkTopTxt);
    assert.ok(apkTopTxt.includes('2027'), 'APK header 2027 harus menampilkan tahun 2027: ' + apkTopTxt);

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Poin 2b-A & 2b-B: Rollover Tahun Baru (buat opsional + dismiss banner vs pindah 1-klik)', async () => {
  const sampleItems = [
    { id: 10, name: 'Internet', price: 350000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
  ];
  const sampleCards = [
    { id: 'c-bca', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '4821', active: true, bal: 2000000 },
  ];
  const t = await freshBoot({
    today: '2027-01-01',
    items: sampleItems,
    cards: sampleCards,
    saldo: 2000000,
    tx: [{ id: 't1', d: '2026-12-20', t: '-', amt: 250000, cat: 'Makan', note: 'Makan siang', cardId: 'c-bca' }],
  });
  const { w, $, click, errs } = t;
  try {
    // 2b-A: 2027 belum ada -> rkRolloverCheck mengembalikan kind 'create'
    const checkA = w.rkRolloverCheck(w.ALL, 2026, 2027);
    assert.equal(checkA.kind, 'create');
    assert.equal(checkA.prevYear, 2026);
    assert.equal(checkA.targetYear, 2027);
    assert.equal(checkA.recurringCount, 1);

    w.rkSyncRolloverUI();
    const modal = $('rk-rollover-modal');
    assert.ok(modal && !modal.hidden, 'popup 2b-A harus terbuka saat 2027 belum ada');

    // Klik "Nanti saja" -> 2027 TIDAK dibuat & banner muncul
    const laterBtn = $('rk-ro-later');
    assert.ok(laterBtn, 'tombol Nanti saja harus ada');
    click(laterBtn);
    assert.equal(w.ALL.data[2027], undefined, 'klik Nanti saja tidak boleh membuat ALL.data[2027]');
    assert.equal(modal.hidden, true, 'popup tertutup setelah klik Nanti saja');
    assert.equal(w.localStorage.getItem('rk-rollover-dismissed-2027'), '1', 'flag dismiss tersimpan');
    const bannerA = $('rk-rollover-banner');
    assert.ok(bannerA && !bannerA.hidden, 'banner tipis harus tampil di atas Dashboard 2026');
    assert.match(bannerA.textContent, /2027/);

    // Klik banner -> buka ulang popup, uncheck bawa tagihan, klik Buat Tahun 2027
    click(bannerA.querySelector('[data-ro-act="open"]'));
    assert.equal(modal.hidden, false, 'klik banner membuka ulang popup');
    const billsChk = $('rk-ro-carry-bills');
    assert.ok(billsChk);
    billsChk.checked = false;
    billsChk.dispatchEvent(new w.Event('change', { bubbles: true }));
    click($('rk-ro-create'));

    assert.ok(w.ALL.data[2027], 'ALL.data[2027] harus dibuat');
    assert.equal(w.ALL.data[2027].items.length, 0, 'uncheck tagihan -> items 2027 kosong');
    assert.equal(w.ALL.data[2027].cards.length, 1, 'kartu ikut terbawa');
    assert.equal(w.ALL.data[2027].cards[0].bal, 1750000, 'default saldo kartu bawa = saldo terkini 2026 (2.000.000 - 250.000)');
    assert.equal(w.ALL.data[2027].saldo, 1750000, 'saldo 2027 sinkron total kartu');
    assert.equal(+w.S.year, 2027, 'berpindah otomatis ke tahun 2027');

    // 2b-B: kembali ke 2026 sementara 2027 sudah ada -> TIDAK ada popup penuh, hanya banner 1-klik
    w.switchYear(2026);
    w.rkSyncRolloverUI();
    assert.equal(modal.hidden, true, '2b-B tidak boleh membuka popup penuh');
    const bannerB = $('rk-rollover-banner');
    assert.ok(bannerB && !bannerB.hidden, '2b-B harus menampilkan banner pindah');
    click(bannerB.querySelector('[data-ro-act="switch"]'));
    assert.equal(+w.S.year, 2027, 'klik banner 2b-B memindahkan S.year ke 2027');

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Poin 2c: Bawa & sinkron tagihan lintas tahun menjaga ritme siklus & konflik default keep_cur', () => {
  const ctx = loadCore();
  assert.equal(typeof ctx.rkDiffBillsAcrossYears, 'function', 'rkDiffBillsAcrossYears wajib tersedia');
  ctx.ALL = ctx.norm({
    year: 2026,
    rev: 0,
    sv: 4,
    data: {
      2026: {
        year: 2026,
        saldo: 0,
        startMonth: 0,
        items: [
          { id: 1, name: 'Kuota 27hr', price: 50000, n: 27, unit: 'hari', start: '2026-12-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
          { id: 2, name: 'Suplemen 2bln', price: 150000, n: 2, unit: 'bulan', start: '2026-11-15', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
          { id: 3, name: 'Bayar Sekali', price: 99000, n: 1, unit: 'sekali', start: '2026-12-20', end: '', cnt: 0, cat: 'Lainnya', ch: [] },
          { id: 4, name: 'Berakhir 2026', price: 75000, n: 1, unit: 'bulan', start: '2026-01-05', end: '2026-10-31', cnt: 0, cat: 'Langganan', ch: [] },
        ],
        paid: {}, skip: {}, real: {}, adj: [], cards: [],
      },
      2027: {
        year: 2027,
        saldo: 0,
        startMonth: 0,
        items: [],
        paid: {}, skip: {}, real: {}, adj: [], cards: [],
      },
    },
  });

  const eligible = ctx.rkRecurringItemsForYear(ctx.ALL, 2026, 2027);
  assert.equal(eligible.length, 2, 'hanya 2 item berulang aktif yang boleh dibawa (skip sekali & selesai 2026)');

  const diff1 = ctx.rkDiffBillsAcrossYears(ctx.ALL.data[2026].items, ctx.ALL.data[2027].items, 2027);
  assert.equal(diff1.added.length, 2);
  ctx.rkApplyBillSync(ctx.ALL, 2026, 2027, { addIds: eligible.map((x) => String(x.id)), updateMap: {} });
  assert.equal(ctx.ALL.data[2027].items.length, 2);

  // Verifikasi siklus berlanjut presisi tanpa reset ke 1 Jan
  const kuota27 = ctx.ALL.data[2027].items.find((x) => x.name === 'Kuota 27hr');
  const sup27 = ctx.ALL.data[2027].items.find((x) => x.name === 'Suplemen 2bln');
  const kDates = ctx.occ(kuota27, 2027).map(ctx.isoD);
  const sDates = ctx.occ(sup27, 2027).map(ctx.isoD);
  assert.equal(kDates[0], '2027-01-06', '2026-12-10 + 27 hari = 2027-01-06');
  assert.equal(kDates[1], '2027-02-02', '2027-01-06 + 27 hari = 2027-02-02');
  assert.equal(sDates[0], '2027-01-15', '2026-11-15 + 2 bulan = 2027-01-15');
  assert.equal(sDates[1], '2027-03-15', '2027-01-15 + 2 bulan = 2027-03-15');

  // Edit manual di 2027 & tambah item baru + ubah harga di 2026
  kuota27.price = 60000;
  ctx.ALL.data[2026].items[0].price = 55000;
  ctx.ALL.data[2026].items.push({ id: 5, name: 'Cloud Baru', price: 30000, n: 1, unit: 'bulan', start: '2026-12-01', end: '', cnt: 0, cat: 'Langganan', ch: [] });

  const diff2 = ctx.rkDiffBillsAcrossYears(ctx.ALL.data[2026].items, ctx.ALL.data[2027].items, 2027);
  assert.equal(diff2.added.length, 1, 'mendeteksi 1 item baru');
  assert.equal(diff2.changed.length, 1, 'mendeteksi 1 konflik perubahan harga');

  // Default conflict resolution = keep_cur -> tidak menimpa editan manual 2027
  ctx.rkApplyBillSync(ctx.ALL, 2026, 2027, { addIds: ['5'], updateMap: { '1': 'keep_cur' } });
  assert.equal(ctx.ALL.data[2027].items.length, 3);
  assert.equal(ctx.ALL.data[2027].items.find((x) => x.name === 'Kuota 27hr').price, 60000, 'editan manual 2027 tetap utuh');

  // Jika user memilih use_prev secara eksplisit -> update sambil menjaga id 2027
  const prevKuotaId = kuota27.id;
  ctx.rkApplyBillSync(ctx.ALL, 2026, 2027, { addIds: [], updateMap: { '1': 'use_prev' } });
  const afterUpdate = ctx.ALL.data[2027].items.find((x) => x.name === 'Kuota 27hr');
  assert.equal(afterUpdate.price, 55000);
  assert.equal(afterUpdate.id, prevKuotaId, 'id item 2027 tetap terjaga');
});

test('Poin 2d: Hapus 2026 aman untuk 2027, sembunyikan tombol sinkron, restoreSnap memulihkan', async () => {
  const t = await freshBoot({
    today: '2027-01-05',
    items: [
      { id: 1, name: 'Internet', price: 300000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 2, name: 'Belum Sinkron', price: 100000, n: 1, unit: 'bulan', start: '2026-02-15', end: '', cnt: 0, cat: 'Langganan', ch: [] },
    ],
    cards: [{ id: 'c1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '1111', active: true, bal: 500000 }],
    saldo: 500000,
    tx: [{ id: 'debt1', d: '2026-11-10', t: '-', amt: 200000, cat: 'Utang', note: 'Budi', debt: 'p+', cardId: 'c1' }],
  });
  const { w, $, errs } = t;
  try {
    w.rkCreateRolloverYear(w.ALL, {
      prevYear: 2026,
      targetYear: 2027,
      startMonth: 0,
      carryCards: true,
      cardDrafts: w.rkBuildCarryCardDrafts(w.ALL, 2026),
      carryBills: true,
    });
    // Hapus 1 item di 2027 agar terlihat ada 1 tagihan berulang di 2026 yang belum dibawa ke 2027
    w.ALL.data[2027].items = w.ALL.data[2027].items.filter((x) => x.name === 'Internet');
    const unsync = w.rkCountUnsyncedRecurringBills(w.ALL, 2026);
    assert.equal(unsync.unsyncedCount, 1);

    const warnHtml = w.rkBuildDeleteYearConfirmHtml(w.ALL, 2026);
    assert.match(warnHtml, /1 tagihan berulang/i);
    assert.match(warnHtml, /2027 tetap aman 100%/i);

    const occ27Before = w.occ(w.ALL.data[2027].items[0], 2027).map(w.isoD);
    const cards27Before = JSON.stringify(w.ALL.data[2027].cards);

    // Simpan snapshot lalu hapus 2026
    const sn = w.snap('Sebelum hapus 2026');
    w.switchYear(2026);
    w.delYear();
    assert.equal(w.ALL.data[2026], undefined, 'tahun 2026 terhapus');
    assert.equal(+w.S.year, 2027, 'pindah ke tahun 2027');
    assert.deepEqual(w.occ(w.ALL.data[2027].items[0], 2027).map(w.isoD), occ27Before, 'occ 2027 tetap identik');
    assert.equal(JSON.stringify(w.ALL.data[2027].cards), cards27Before, 'kartu 2027 tetap utuh');
    assert.equal(w.kasLinked().tx.filter((x) => x.id === 'debt1').length, 1, 'utang/piutang aktif tetap utuh');

    const syncBtn = $('btn-sync-prev-yr');
    assert.ok(!syncBtn || syncBtn.hidden, 'tombol sinkron harus tersembunyi setelah 2026 dihapus');
    assert.equal($('btn-copy-next-yr'), null, 'tombol lama #btn-copy-next-yr wajib sudah dihapus di Desktop');
    assert.equal($('m-btn-copy-next'), null, 'tombol lama #m-btn-copy-next wajib sudah dihapus di APK');

    // Urungkan (restoreSnap) -> 2026 & tombol sinkron kembali
    w.restoreSnap(sn.t);
    w.switchYear(2027);
    w.renderAll();
    assert.ok(w.ALL.data[2026], 'restoreSnap memulihkan tahun 2026');
    assert.equal($('btn-sync-prev-yr').hidden, false, 'tombol sinkron Desktop muncul kembali setelah restoreSnap');
    assert.ok($('tab-item').contains($('btn-sync-prev-yr')), '#btn-sync-prev-yr berada di dalam #tab-item');
    w.setShellMode('mobile-app');
    w.renderAll();
    assert.equal($('m-btn-copy-next'), null, 'tombol lama #m-btn-copy-next tetap tidak ada setelah APK dirender');
    assert.equal($('m-btn-sync-prev-yr').hidden, false, 'tombol sinkron APK muncul kembali setelah restoreSnap');
    assert.ok($('m-jad-pane-manage').contains($('m-btn-sync-prev-yr')), '#m-btn-sync-prev-yr berada di dalam #m-jad-pane-manage');

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Poin 2e: Default saldo bawa kartu = saldo terkini 2026 + override per kartu & Set Rp 0', () => {
  const ctx = loadCore();
  ctx.ALL = ctx.norm({
    year: 2026,
    rev: 0,
    sv: 4,
    data: {
      2026: {
        year: 2026,
        saldo: 5000000,
        startMonth: 0,
        items: [], paid: {}, skip: {}, real: {}, adj: [],
        cards: [
          { id: 'c1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '1234', active: true, bal: 3000000 },
          { id: 'c2', bankId: 'tunai', bank: 'Tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet', last4: '', active: true, bal: 2000000 },
        ],
      },
    },
    kas: {
      pr: {
        main: {
          id: 'main',
          name: 'Kas Utama',
          link: true,
          tx: [
            { id: 'x1', d: '2026-10-05', t: '-', amt: 700000, cat: 'Belanja', note: 'Groceries', cardId: 'c1' },
            { id: 'x2', d: '2026-11-12', t: '+', amt: 300000, cat: 'Pemasukan', note: 'Refund', cardId: 'c2' },
          ],
        },
      },
    },
  });

  const drafts = ctx.rkBuildCarryCardDrafts(ctx.ALL, 2026, '2026-12-31');
  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].bal, 2300000, 'BCA terkini = 3.000.000 - 700.000');
  assert.equal(drafts[0].defaultCarryBal, 2300000);
  assert.equal(drafts[1].bal, 2300000, 'Tunai terkini = 2.000.000 + 300.000');

  // Override manual & Set Rp 0 pada kartu kedua
  drafts[0].bal = 1500000;
  drafts[1].bal = 0;

  const y27 = ctx.rkCreateRolloverYear(ctx.ALL, {
    prevYear: 2026,
    targetYear: 2027,
    startMonth: 0,
    carryCards: true,
    cardDrafts: drafts,
    carryBills: false,
  });
  assert.equal(y27.cards[0].bal, 1500000);
  assert.equal(y27.cards[1].bal, 0);
  assert.equal(y27.cards[0].defaultCarryBal, undefined, 'field sementara defaultCarryBal harus dibersihkan');
  assert.equal(y27.saldo, 1500000, 'saldo awal 2027 persis sama dengan jumlah kartu aktif (Rp 0 drift)');
});

test('Bug 1: Editor saldo awal kartu tidak lagi memiliki tombol batch zero-all atau restore-prev', async () => {
  const t = await freshBoot({ today: '2026-12-27' });
  const { w, errs } = t;
  try {
    const host = w.document.createElement('div');
    w.document.body.appendChild(host);
    w.rkRenderCarryCardEditor(host, {
      prevYear: 2026,
      targetYear: 2027,
      cards: [{ id: 'c1', bank: 'BCA', alias: 'BCA', last4: '1111', active: true, bal: 500000, defaultCarryBal: 500000 }],
      onChange: () => {},
    });
    assert.equal(host.querySelector('[data-ce-act="zero-all"]'), null, 'tombol Mulai Semua dari Rp 0 wajib dihapus');
    assert.equal(host.querySelector('[data-ce-act="restore-prev"]'), null, 'tombol Kembalikan Saldo wajib dihapus');
    assert.ok(host.querySelector('[data-ce-zero="0"]'), 'tombol Set Rp 0 per kartu wajib tetap tersedia');
    assert.ok(host.querySelector('[data-ce-in="0"]'), 'input nominal per kartu wajib tetap tersedia');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Bug 2: Seluruh kalender transaksi & filter tanggal terkunci ke tahun aktif S.year', async () => {
  const t = await freshBoot({ today: '2026-12-27' });
  const { w, $, click, errs } = t;
  try {
    w.ALL.data[2027] = { year: 2027, saldo: 0, startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [], cards: [] };
    w.switchYear(2027);
    w.renderKas();

    // Desktop kas-cal
    w.brDrawKasCal();
    const kPop = $('kas-cal-popover');
    assert.ok(kPop.textContent.includes('2027'), 'brDrawKasCal wajib terbuka di tahun 2027');
    assert.equal(kPop.textContent.includes('Hari Ini'), false, 'Hari Ini wajib disembunyikan saat S.year !== todayYear');
    assert.equal(kPop.textContent.includes('Kemarin'), false, 'Kemarin wajib disembunyikan saat S.year !== todayYear');

    // Pindah ke Januari 2027 -> panah < disabled & klik tidak boleh ke 2026
    w.BR_STATE.kasCalYear = 2027;
    w.BR_STATE.kasCalMonth = 0;
    w.brDrawKasCal();
    const prevBtn = kPop.querySelector('[data-kcal-mv="-1"]');
    assert.equal(prevBtn.disabled, true, 'panah < wajib disabled di Januari 2027');
    click(prevBtn);
    assert.equal(w.BR_STATE.kasCalYear, 2027, 'klik < di Jan 2027 tidak boleh turun ke 2026');
    assert.equal(w.BR_STATE.kasCalMonth, 0);

    // Pindah ke Desember 2027 -> panah > disabled & klik tidak boleh ke 2028
    w.BR_STATE.kasCalMonth = 11;
    w.brDrawKasCal();
    const nextBtn = kPop.querySelector('[data-kcal-mv="1"]');
    assert.equal(nextBtn.disabled, true, 'panah > wajib disabled di Desember 2027');
    click(nextBtn);
    assert.equal(w.BR_STATE.kasCalYear, 2027, 'klik > di Des 2027 tidak boleh naik ke 2028');
    assert.equal(w.BR_STATE.kasCalMonth, 11);

    // Desktop range cal
    w.BR_STATE.kasRangeViewYear = 2027;
    w.BR_STATE.kasRangeViewMonth = 0;
    w.brDrawKasRangeCal();
    const rPop = $('kas-range-popover');
    assert.ok(rPop.textContent.includes('2027'), 'brDrawKasRangeCal wajib terbuka di 2027');
    assert.equal(rPop.querySelector('[data-krng-mv="-1"]').disabled, true, 'range < wajib disabled di Jan 2027');
    assert.equal(rPop.querySelector('[data-preset-pop="7d"]'), null, 'preset 7 Hari wajib disembunyikan saat S.year !== todayYear');

    // APK m-kas-date locked to 2027
    w.setShellMode('mobile-app');
    w.renderMobKas();
    w.MOB_CAL_VIEW['m-kas-date'] = { y: 2027, m: 0 };
    w.mobDrawCal('m-kas-date');
    const mPop = $('m-kas-date-cal');
    assert.ok(mPop.textContent.includes('2027'), 'APK m-kas-date wajib menampilkan 2027');
    assert.equal(mPop.querySelector('[data-mcal-mv="m-kas-date|-1"]').disabled, true, 'APK < wajib disabled di Jan 2027');
    assert.equal(mPop.textContent.includes('Hari Ini'), false, 'APK Hari Ini wajib disembunyikan di 2027');
    assert.equal($('m-kas-date').value.slice(0, 4), '2027', 'default m-kas-date wajib di tahun 2027');

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Bug 3 & Bug 5: Daftar kartu per tahun di #yr-panel & #m-fs-periode + tambah kartu baru di 2028 tanpa mencemari 2027', async () => {
  const t = await freshBoot({ today: '2027-01-05' });
  const { w, $, click, fire, errs } = t;
  try {
    w.ALL.data[2026].cards = [
      { id: 'c26-1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'Kartu 26', last4: '1111', active: true, bal: 1000000 },
    ];
    w.ALL.data[2026].saldo = 1000000;
    w.ALL.data[2027] = {
      year: 2027,
      saldo: 2000000,
      startMonth: 0,
      smManual: true,
      items: [], paid: {}, skip: {}, real: {}, adj: [],
      cards: [
        { id: 'c27-1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'Kartu 27A', last4: '4821', active: true, bal: 1200000 },
        { id: 'c27-2', bankId: 'tunai', bank: 'Tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet 27', last4: '', active: true, bal: 800000 },
      ],
    };
    w.switchYear(2027);
    w.rkSyncV2StoresFromState('seed');

    // Desktop #yr-panel
    w.brOpenYrPanel();
    assert.equal($('p11-yr-list').querySelectorAll('.p11-yr-item').length, 2, 'awal di 2027 menampilkan 2 kartu 2027');

    // Pindah ke tahun existing 2026 -> hanya 1 kartu 2026
    $('year').value = '2026';
    $('year').dispatchEvent(new w.Event('input', { bubbles: true }));
    $('year').dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal($('p11-yr-list').querySelectorAll('.p11-yr-item').length, 1, 'memilih 2026 wajib menampilkan hanya 1 kartu 2026');
    assert.ok($('p11-yr-list').textContent.includes('Kartu 26'));

    // Pindah ke tahun baru 2028 + uncheck Bawa daftar kartu -> 0 kartu
    $('year').value = '2028';
    $('year').dispatchEvent(new w.Event('input', { bubbles: true }));
    $('year').dispatchEvent(new w.Event('change', { bubbles: true }));
    const carryChk = $('p11-yr-carry');
    carryChk.checked = false;
    carryChk.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal($('p11-yr-list').querySelectorAll('.p11-yr-item').length, 0, '2028 dengan uncheck Bawa kartu wajib menampilkan 0 kartu');

    // Tambah kartu baru "daffa · 2121 · Rp 3.000.000" di tahun 2028 -> Simpan
    $('p11-yr-alias').value = 'daffa';
    $('p11-yr-last4').value = '2121';
    $('p11-yr-bal').value = '3000000';
    $('p11-yr-bal').dispatchEvent(new w.Event('input', { bubbles: true }));
    click($('p11-yr-add-btn'));
    assert.equal($('p11-yr-list').querySelectorAll('.p11-yr-item').length, 1, 'kartu daffa masuk draft 2028');
    click($('yr-done'));

    assert.equal(w.ALL.data[2028].cards.length, 1, 'kartu daffa wajib tersimpan di ALL.data[2028].cards (shouldCarry=false)');
    assert.equal(w.ALL.data[2028].cards[0].alias, 'daffa');
    assert.equal(w.ALL.data[2028].cards[0].last4, '2121');
    assert.equal(w.ALL.data[2028].cards[0].bal, 3000000);
    assert.equal(w.ALL.data[2028].saldo, 3000000);
    assert.equal(w.ALL.data[2027].cards.length, 2, 'ALL.data[2027].cards tidak boleh berubah');

    // Ulangi dengan shouldCarry = true untuk tahun baru 2029
    w.switchYear(2027);
    w.brOpenYrPanel();
    $('year').value = '2029';
    $('year').dispatchEvent(new w.Event('input', { bubbles: true }));
    $('year').dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal($('p11-yr-carry').checked, true);
    $('p11-yr-alias').value = 'bonus29';
    $('p11-yr-last4').value = '9999';
    $('p11-yr-bal').value = '500000';
    $('p11-yr-bal').dispatchEvent(new w.Event('input', { bubbles: true }));
    click($('p11-yr-add-btn'));
    click($('yr-done'));
    assert.equal(w.ALL.data[2029].cards.length, 3, '2029 dengan carry=true wajib memuat 2 kartu carry + 1 kartu manual');
    assert.equal(w.ALL.data[2029].saldo, 2500000, 'saldo 2029 = 1.200.000 + 800.000 + 500.000');
    assert.equal(w.ALL.data[2027].cards.length, 2, 'ALL.data[2027].cards tetap utuh');

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('Bug 4: Pergantian tahun 2026 <-> 2027 <-> 2028 menjaga Desktop Hero === APK Hero === Total Saldo Kartu Aktif', async () => {
  const t = await freshBoot({ today: '2027-01-05' });
  const { w, $, errs } = t;
  try {
    w.ALL.data[2026].cards = [
      { id: 'a1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'BCA', last4: '1111', active: true, bal: 2000000 },
      { id: 'a2', bankId: 'tunai', bank: 'Tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Tunai', last4: '', active: true, bal: 500000 },
    ];
    w.ALL.data[2026].saldo = 2500000;
    w.ALL.data[2027] = {
      year: 2027,
      saldo: 999999, // sengaja stale untuk menguji koreksi p11EnforceUnifiedSaldo
      startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [],
      cards: [
        { id: 'b1', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'Aktif', last4: '2222', active: true, bal: 1500000 },
        { id: 'b2', bankId: 'bni', bank: 'BNI', tierId: 'bni-silver', alias: 'Nonaktif', last4: '3333', active: false, bal: 700000 },
      ],
    };
    w.ALL.data[2028] = {
      year: 2028,
      saldo: 777777, // sengaja stale padahal 0 kartu
      startMonth: 0, smManual: true, items: [], paid: {}, skip: {}, real: {}, adj: [],
      cards: [],
    };
    const expectByYear = { 2026: 2500000, 2027: 1500000, 2028: 0 };

    for (const yr of [2026, 2027, 2028, 2026, 2028, 2027]) {
      w.setShellMode('browser');
      w.switchYear(yr);
      const deskTxt = ($('rincian-saldo-now') || {}).textContent || '';
      const deskNum = parseInt(deskTxt.replace(/[^\d-]/g, ''), 10) || 0;
      assert.equal(w.S.saldo, expectByYear[yr], 'S.saldo tahun ' + yr);
      assert.equal(deskNum, expectByYear[yr], 'Desktop Hero tahun ' + yr + ' got ' + deskTxt);

      w.setShellMode('mobile-app');
      w.syncApkHeroYearlyTotals();
      const apkTxt = ($('m-rincian-saldo') || {}).textContent || '';
      const apkNum = parseInt(apkTxt.replace(/[^\d-]/g, ''), 10) || 0;
      assert.equal(apkNum, expectByYear[yr], 'APK Hero tahun ' + yr + ' got ' + apkTxt);
      assert.equal(deskNum, apkNum, 'Desktop Hero === APK Hero tahun ' + yr);
    }

    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('APK carry kartu: + Tahun 2028 -> toggle Bawa daftar kartu ON -> Terapkan Periode menyimpan semua kartu & saldo ke 2028', async () => {
  const t = await freshBoot({ today: '2027-01-10', shell: 'mobile-app' });
  const { w, $, click, fire, errs } = t;
  try {
    w.ALL.data[2027] = {
      year: 2027,
      saldo: 4500000,
      startMonth: 0,
      smManual: true,
      items: [], paid: {}, skip: {}, real: {}, adj: [],
      cards: [
        { id: 'c-bca', bankId: 'bca', bank: 'BCA', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1122', active: true, bal: 3000000 },
        { id: 'c-cash', bankId: 'tunai', bank: 'Tunai', tierId: 'tunai-dompet', isCash: true, kind: 'cash', alias: 'Dompet', last4: '', active: true, bal: 1500000 },
      ],
    };
    w.kasLinked().tx = [
      { id: 'tx-c1', d: '2027-01-05', t: '-', amt: 400000, cat: 'Belanja', note: 'Groceries', cardId: 'c-bca' },
    ];
    w.switchYear(2027);
    if (typeof w.p11LoadCardsStore === 'function') w.p11LoadCardsStore();
    if (typeof w.p11SyncCardArrays === 'function') w.p11SyncCardArrays(2027);
    w.renderAll();

    // Open #m-fs-periode and then #m-sheet-fsp-period
    if (typeof w.openMobPeriodeSheet === 'function') w.openMobPeriodeSheet();
    const periodPill = $('m-fsp-period-pill');
    assert.ok(periodPill, '#m-fsp-period-pill tersedia di #m-fs-periode');
    click(periodPill);

    const sh = $('m-sheet-fsp-period');
    assert.ok(sh && sh.classList.contains('open'), '#m-sheet-fsp-period terbuka');
    const addYrBtn = $('m-fsp-ps-addyr');
    assert.ok(addYrBtn, '#m-fsp-ps-addyr tersedia');
    click(addYrBtn);

    const carryToggle = $('m-fsp-ps-carry');
    assert.ok(carryToggle, '#m-fsp-ps-carry tersedia untuk tahun baru 2028');
    assert.equal(carryToggle.checked, true, 'toggle bawa kartu default ON');
    assert.ok($('m-fsp-ps-carry-editor') && !$('m-fsp-ps-carry-editor').hidden, 'editor carry kartu tampil');

    // Toggle OFF then ON again to confirm rebuild from prevYear works
    carryToggle.checked = false;
    fire(carryToggle, 'change');
    carryToggle.checked = true;
    fire(carryToggle, 'change');
    assert.ok($('m-fsp-ps-carry-editor') && !$('m-fsp-ps-carry-editor').hidden, 'editor carry kartu tampil kembali saat ON');

    click($('m-fsp-ps-apply'));
    assert.ok(w.ALL.data[2028], 'tahun 2028 tersimpan di ALL.data');
    assert.equal(w.ALL.data[2028].cards.length, w.ALL.data[2027].cards.length, 'semua kartu 2027 terbawa ke 2028');
    assert.equal(+w.S.year, 2028, 'tahun aktif pindah ke 2028');
    assert.equal((w.S.cards || []).length, 2, 'S.cards memiliki 2 kartu di 2028');
    const carriedBca = w.ALL.data[2028].cards.find((c) => c.id === 'c-bca');
    assert.ok(carriedBca && carriedBca.bal === 2600000, 'saldo bawa BCA = saldo terkini 2027 (2.600.000)');
    assert.equal(w.ALL.data[2028].saldo, 4100000, 'saldo awal 2028 = 2.600.000 + 1.500.000');
    assert.equal(w.ALL.data[2027].cards.length, 2, 'kartu 2027 tidak rusak');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
