/**
 * Uji Unit & Integrasi JSDOM Fase 4 — Migrasi UI Proto APK (#mobile-app-shell) ke Produksi.
 * Menguji 7 area Fase 4 tanpa side-store prototipe dan tanpa menyentuh Desktop (#browser-shell).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function freshApkBoot(opts) {
  const t = boot();
  await t.ready();
  const { w } = t;
  w.__today = (opts && opts.today) || '2026-12-19';
  Object.keys(w.ALL.data).forEach((k) => { if (+k !== 2026) w.ALL.data[k].items = []; });
  w.switchYear(2026);
  w.S.startMonth = 11;
  w.S.smManual = true;
  w.S.items = (opts && opts.items) || [];
  w.S.paid = (opts && opts.paid) || {};
  w.S.skip = {};
  w.S.real = (opts && opts.real) || {};
  w.S.cards = (opts && opts.cards) || [];
  w.S.saldo = (opts && opts.saldo != null) ? opts.saldo : 0;
  const P = w.kasLinked();
  if (P) P.tx = (opts && opts.tx) || [];
  w.save();
  w.setShellMode('mobile-app');
  w.renderAll();
  return t;
}

function fireTouch(w, el, type, x, y) {
  const ev = new w.Event(type, { bubbles: true, cancelable: true });
  const pt = { clientX: x, clientY: y, pageX: x, pageY: y };
  Object.defineProperty(ev, 'touches', { value: (type === 'touchend' || type === 'touchcancel') ? [] : [pt] });
  Object.defineProperty(ev, 'changedTouches', { value: [pt] });
  el.dispatchEvent(ev);
  return ev;
}

function firePointer(w, el, type, x, y, pointerId) {
  const ev = new w.Event(type, { bubbles: true, cancelable: true });
  ev.pointerId = pointerId || 1;
  ev.pointerType = 'touch';
  ev.button = 0;
  ev.clientX = x;
  ev.clientY = y;
  el.dispatchEvent(ev);
  return ev;
}

test('1. Auth Gate APK (#p2-auth-apk): tersembunyi lokal, aktif saat cloud tanpa sesi, authGoogle & onboarding akun baru', async () => {
  const t = await freshApkBoot();
  const { w, $, click, errs } = t;
  try {
    const gate = $('p2-auth-apk');
    assert.ok(gate, '#p2-auth-apk harus tersedia di dalam #mobile-app-shell');
    assert.equal(gate.hidden, true, 'mode lokal/offline (!rkCloudActive) menyembunyikan #p2-auth-apk');
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), false, 'html tidak boleh p2-logged-out saat offline');

    let authGoogleCalls = 0;
    w.SB_URL = 'https://example.supabase.co';
    w.SB_KEY = 'anon-key-test';
    w.supabase = { createClient: () => ({}) };
    w.sbUser = null;
    w.authGoogle = () => {
      authGoogleCalls++;
      return Promise.resolve({ ok: true });
    };
    assert.equal(typeof w.syncApkAuthGate, 'function', 'syncApkAuthGate harus diekspos');
    w.syncApkAuthGate();
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), true, 'cloud tanpa user mengaktifkan p2-logged-out');
    assert.equal(gate.hidden, false, '#p2-auth-apk tampil saat cloud aktif tanpa sesi');

    const gBtn = $('p2-btn-google-apk');
    assert.ok(gBtn, 'tombol #p2-btn-google-apk harus ada');
    click(gBtn);
    assert.equal(authGoogleCalls, 1, 'klik #p2-btn-google-apk memanggil authGoogle() asli');

    const newUser = { id: 'u-apk-onb-1', email: 'apk@gmail.com', user_metadata: { full_name: 'Raka' } };
    w.sbUser = newUser;
    w.acctUI(newUser);
    assert.equal(gate.hidden, true, 'setelah login, #p2-auth-apk tersembunyi');
    await new Promise((r) => setTimeout(r, 120));
    const fsPer = $('m-fs-periode');
    assert.ok(fsPer && fsPer.classList.contains('is-open'), 'akun Google baru kosong otomatis membuka #m-fs-periode sekali per akun');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('2. Header Tema 1-Klik (#m-btn-theme), Notifikasi Full-Screen (#m-fs-notif) 3-tingkat & PTR Scroll Guard', async () => {
  const t = await freshApkBoot({
    items: [
      { id: 201, name: 'Internet Rumah', price: 350000, n: 1, unit: 'bulan', start: '2026-12-17', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 202, name: 'Spotify Family', price: 86900, n: 1, unit: 'bulan', start: '2026-12-19', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 203, name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    // Tombol tema 1-klik
    const themeBtn = $('m-btn-theme');
    assert.ok(themeBtn && themeBtn.closest('.mt-actions'), '#m-btn-theme harus ada di .mt-actions');
    const initialTheme = w.document.documentElement.getAttribute('data-theme') || 'light';
    click(themeBtn);
    const toggledTheme = w.document.documentElement.getAttribute('data-theme');
    assert.notEqual(toggledTheme, initialTheme, 'klik #m-btn-theme mengganti tema 1-klik');
    click(themeBtn);
    assert.equal(w.document.documentElement.getAttribute('data-theme'), initialTheme, 'klik kedua mengembalikan tema');

    // Klik lonceng membuka #m-fs-notif full-screen (bukan popover)
    click($('m-btn-notif'));
    const notifFs = $('m-fs-notif');
    assert.ok(notifFs && notifFs.classList.contains('is-open'), 'klik #m-btn-notif membuka #m-fs-notif.is-open');
    assert.equal($('m-notif-popover').classList.contains('open'), false, '#m-notif-popover lama tidak terbuka');
    assert.equal(notifFs.querySelector('[data-mquickpaid]'), null, '#m-fs-notif tidak boleh punya tombol Lunas instan tanpa pilih kartu');
    assert.ok(notifFs.querySelector('.m-fsn-dot.is-late'), 'item terlambat memakai indikator .is-late');
    assert.ok(notifFs.querySelector('.m-fsn-dot.is-today'), 'item hari ini memakai indikator .is-today');
    assert.ok(notifFs.querySelector('.m-fsn-dot:not(.is-late):not(.is-today)'), 'item besok memakai indikator netral');

    // PTR Guard saat #m-fs-notif terbuka -> tidak memicu refresh & 0 haptic
    let hapticCount = 0;
    const origCap = w.Capacitor;
    w.Capacitor = {
      isNativePlatform: () => true,
      isPluginAvailable: (n) => n === 'Haptics',
      Plugins: { Haptics: { impact: () => { hapticCount++; return Promise.resolve(); }, vibrate: () => { hapticCount++; return Promise.resolve(); } } },
    };
    w._rkPtrReset();
    fireTouch(w, notifFs, 'touchstart', 160, 120);
    fireTouch(w, notifFs, 'touchmove', 160, 260);
    fireTouch(w, notifFs, 'touchend', 160, 260);
    assert.equal($('mobile-app-shell').getAttribute('data-refreshing'), null, 'PTR diblokir saat #m-fs-notif terbuka');
    assert.equal(hapticCount, 0, 'PTR tidak memicu haptic saat overlay terbuka');

    // Klik item di #m-fs-notif hanya menandai dibaca tanpa membuka #m-fs-bill
    const lateRow = notifFs.querySelector('.m-fsn-item-wrap[data-fsn-key^="201|"] .m-fsn-row');
    assert.ok(lateRow, 'baris notifikasi item 201 harus ada');
    assert.equal(/Ketuk untuk meninjau atau melunasi/i.test(lateRow.textContent), false, 'deskripsi notifikasi tanpa kalimat ketuk untuk meninjau');
    const countBefore = (notifFs.querySelector('#m-fsn-count') || {}).textContent || '';
    click(lateRow);
    const lateDot = lateRow.querySelector('.m-fsn-dot');
    assert.ok(lateDot && lateDot.classList.contains('is-read'), 'titik notifikasi berubah menjadi .is-read');
    const billFs = $('m-fs-bill');
    assert.equal(!!(billFs && billFs.classList.contains('is-open')), false, 'ketuk item di #m-fs-notif tidak boleh membuka #m-fs-bill');
    const countAfter = (notifFs.querySelector('#m-fsn-count') || {}).textContent || '';
    assert.notEqual(countAfter, countBefore, 'penghitung #m-fsn-count berkurang setelah ditandai dibaca');

    // Tutup overlay, uji PTR scroll guard pada kontainer dalam dengan scrollTop > 2
    click(notifFs.querySelector('#m-fsn-back'));
    assert.equal(notifFs.classList.contains('is-open'), false, '#m-fs-notif tertutup');

    const innerScroll = w.document.createElement('div');
    innerScroll.style.overflowY = 'auto';
    Object.defineProperty(innerScroll, 'scrollHeight', { configurable: true, value: 600 });
    Object.defineProperty(innerScroll, 'clientHeight', { configurable: true, value: 200 });
    Object.defineProperty(innerScroll, 'scrollTop', { configurable: true, value: 48 });
    $('m-tab-rincian').appendChild(innerScroll);
    $('m-main').scrollTop = 0;
    w._rkPtrReset();
    hapticCount = 0;
    fireTouch(w, innerScroll, 'touchstart', 160, 120);
    fireTouch(w, innerScroll, 'touchmove', 160, 260);
    fireTouch(w, innerScroll, 'touchend', 160, 260);
    assert.equal($('mobile-app-shell').getAttribute('data-refreshing'), null, 'PTR diblokir saat kontainer dalam memiliki scrollTop > 2');
    assert.equal(hapticCount, 0, 'PTR tidak memicu haptic saat scroll kontainer dalam belum di atas');
    innerScroll.remove();
    w.Capacitor = origCap;
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('3. Floating Capsule Dock (4 tab + sliding pill), Speed-Dial FAB 4-opsi & Sheet NFC tanpa simulasi proto', async () => {
  const t = await freshApkBoot();
  const { w, $, click, errs } = t;
  try {
    const pill = $('m-dock-pill');
    const slider = $('m-dock-slider');
    assert.ok(pill && slider, '#m-dock-pill dan #m-dock-slider harus terpasang');
    const btns = Array.from(pill.querySelectorAll('.bn-btn'));
    assert.equal(btns.length, 4, 'dock kapsul memuat tepat 4 tab');
    assert.deepEqual(
      btns.map((b) => b.querySelector('.m-dock-lbl').textContent.trim()),
      ['Home', 'Kartu', 'Tagihan', 'Lainnya'],
      'label 4 tab adalah Home, Kartu, Tagihan, Lainnya'
    );
    assert.equal(btns[0].getAttribute('data-mtab'), 'rincian');
    assert.equal(btns[1].getAttribute('data-mtab'), 'kas');
    assert.equal(btns[2].getAttribute('data-mtab'), 'jadwal');
    assert.equal(btns[3].id, 'm-btn-more');

    const fab = $('m-rk-fab');
    const fabTrig = $('m-yr-btn-center');
    assert.ok(fab && fabTrig, '#m-rk-fab dan #m-yr-btn-center tersedia');
    click(fabTrig);
    assert.equal(fab.classList.contains('is-open'), true, 'klik + membuka Speed-Dial FAB');
    const opts = Array.from(fab.querySelectorAll('.fab-opt')).map((b) => b.id);
    assert.deepEqual(
      opts,
      ['m-fab-opt-nfc', 'm-fab-opt-card', 'm-fab-opt-bill', 'm-fab-opt-tx'],
      'urutan 4 opsi FAB dari atas ke bawah benar'
    );

    // Buka sheet NFC di lingkungan non-native -> pesan ramah & NOL teks simulasi proto
    click($('m-fab-opt-nfc'));
    await new Promise((r) => setTimeout(r, 20));
    const nfcSheet = $('m-sheet-nfc-emoney');
    assert.ok(nfcSheet && nfcSheet.classList.contains('open'), '#m-sheet-nfc-emoney terbuka');
    assert.ok(/NFC hanya tersedia di perangkat Android/i.test(nfcSheet.textContent), 'pesan guard non-native tampil ramah');
    assert.equal(/SIMULASI TAP NFC/i.test(nfcSheet.textContent), false, 'DILARANG memuat teks SIMULASI TAP NFC di produksi');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('4. Tab Home: Sagewell Hero bebas double-count transfer, 2 KPI ringkas, sembunyikan chart lama, Tagihan Terdekat & Transaksi Terakhir', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_jago', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Kantong', last4: '0391', bal: 5000000, active: true },
      { id: 'c_mandiri', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Utama', last4: '4820', bal: 3000000, active: true },
    ],
    items: [
      { id: 401, name: 'WiFi Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-12-17', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 402, name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-12-19', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 403, name: 'Netflix Premium', price: 186000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
    ],
    tx: [
      { id: 'tx_g', d: '2026-12-01', t: '+', amt: 2000000, cat: 'Gaji', note: 'Gaji Desember', cardId: 'c_mandiri' },
      { id: 'tx_m', d: '2026-12-10', t: '-', amt: 150000, cat: 'Makanan', note: 'Kopi Kenangan', cardId: 'c_jago' },
    ],
  });
  const { w, $, click, errs } = t;
  try {
    w.rkCreateTransferPair({ fromCardId: 'c_mandiri', toCardId: 'c_jago', amount: 500000, adminFee: 0, date: '2026-12-14', note: 'Top up', year: 2026 });
    w.rkSyncYearSaldoFromCards(2026);
    w.renderAll();

    const hero = $('mobile-app-shell').querySelector('.wallet-hero.m-hero-sage');
    assert.ok(hero, 'Sagewell hero .wallet-hero.m-hero-sage terpasang');
    assert.equal($('m-hs-inc-yr').textContent.trim(), 'Rp 2.000.000', 'Total Pemasukan tahun aktif tidak menghitung ganda transfer');
    assert.equal($('m-hs-out-yr').textContent.trim(), 'Rp 150.000', 'Total Pengeluaran tahun aktif tidak menghitung ganda transfer');

    // Hero non-interaktif: ketuk hero tidak lagi membuka #m-sheet-cards
    assert.equal(hero.getAttribute('role'), null, 'hero tidak memiliki role button');
    assert.equal(hero.getAttribute('tabindex'), null, 'hero tidak memiliki tabindex');
    click(hero);
    assert.ok(!($('m-sheet-cards') && $('m-sheet-cards').classList.contains('open')), 'ketuk hero tidak membuka #m-sheet-cards');

    // KPI 2 kotak ringkas
    assert.equal($('m-metric-end-lbl').textContent.trim(), 'Saldo akhir (inc tagihan)');
    assert.equal($('m-metric-jatah-lbl').textContent.trim(), 'Jatah harian');
    assert.equal($('m-metric-end-sub').textContent.trim(), 'Akhir Des 2026');

    // Tagihan Terdekat warna 3-tingkat
    const billRows = Array.from($('m-upcoming-bills').querySelectorAll('.m-cc-bill-row'));
    assert.equal(billRows.length, 3, '3 tagihan terdekat tampil');
    assert.equal(billRows[0].querySelector('.m-cc-bill-date').classList.contains('is-urgent'), true, 'terlambat -> is-urgent');
    assert.equal(billRows[1].querySelector('.m-cc-bill-date').classList.contains('is-today'), true, 'hari ini -> is-today');
    assert.equal(billRows[2].querySelector('.m-cc-bill-date').classList.contains('is-urgent'), false, 'besok tidak merah');
    assert.equal(billRows[2].querySelector('.m-cc-bill-date').classList.contains('is-today'), false, 'besok tidak amber');

    // Transaksi Terakhir mengkolaps pasangan transfer menjadi 1 baris
    const txRows = Array.from($('m-recent-tx').querySelectorAll('.m-cc-bill-row'));
    assert.equal(txRows.length, 3, 'Gaji + Kopi + 1 baris Transfer terkolaps');
    assert.ok(txRows.some((r) => r.textContent.includes('→')), 'baris transfer menampilkan Dari → Ke');

    // Klik baris transaksi membuka #m-fs-tx
    click(txRows[0]);
    assert.ok($('m-fs-tx') && ($('m-fs-tx').classList.contains('is-open') || $('m-fs-tx').classList.contains('open')), 'klik transaksi membuka #m-fs-tx');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('5. Tab Kartu (Stack, Swipe, Spotlight 3D, Statistik Heatmap Terkunci Tahun) & #m-fs-periode (Shake & Kunci Edit Saldo)', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_jago', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Kantong', last4: '0391', bal: 4000000, active: true },
      { id: 'c_tunai', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', bal: 300000, isCash: true, kind: 'cash', active: true },
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', bal: 2000000, active: false },
    ],
    tx: [
      { id: 'tx_1', d: '2026-12-05', t: '-', amt: 250000, cat: 'Makanan', note: 'Superindo', cardId: 'c_jago' },
      { id: 'tx_2', d: '2026-12-10', t: '+', amt: 1500000, cat: 'Gaji', note: 'Bonus', cardId: 'c_jago' },
    ],
  });
  const { w, $, click, fire, errs } = t;
  try {
    w.rkCreateTransferPair({ fromCardId: 'c_jago', toCardId: 'c_tunai', amount: 100000, adminFee: 0, date: '2026-12-12', note: 'Tarik tunai', year: 2026 });
    w.rkSyncYearSaldoFromCards(2026);
    w.switchMobileTab('kas');

    // Sub-tab & header 4 ikon
    assert.ok($('m-kas-top-subtabs'), '#m-kas-top-subtabs tersedia');
    assert.equal($('m-kas-card-cnt').textContent.trim(), '3', 'badge jumlah kartu = 3');
    ['m-kas-btn-privacy', 'm-kas-btn-transfer', 'm-kas-btn-all-hist', 'm-kas-btn-debt'].forEach((id) => {
      assert.ok($(id), 'tombol ikon #' + id + ' tersedia');
    });

    // Stack memuat 3 kartu termasuk Tunai
    const stack = $('m-kas-wallet-stack');
    const itemsBefore = Array.from(stack.querySelectorAll('.m-kas-stack-item')).map((el) => el.dataset.cardId);
    assert.equal(itemsBefore.length, 3, '3 kartu ter-render di tumpukan');
    assert.ok(stack.querySelector('.is-cash-card'), 'desain kartu Tunai (Dompet) ter-render');

    // Toggle privasi blur
    click($('m-kas-btn-privacy'));
    assert.equal($('m-kas-btn-privacy').getAttribute('aria-pressed'), 'true', 'mode privasi kartu aktif');
    click($('m-kas-btn-privacy'));
    assert.equal($('m-kas-btn-privacy').getAttribute('aria-pressed'), 'false', 'mode privasi kartu nonaktif');

    // Toggle switch kartu aktif/nonaktif -> sinkron saldo
    const frontItem = stack.querySelector('.m-kas-stack-item.is-front');
    const frontId = frontItem.dataset.cardId;
    click(frontItem.querySelector('.m-kas-card-switch'));
    assert.equal(w.S.cards.find((c) => c.id === frontId).active, false, 'switch menonaktifkan kartu');
    click(stack.querySelector('.m-kas-stack-item[data-card-id="' + frontId + '"]'));
    const spot = $('m-kas-spotlight');
    assert.ok(spot && spot.classList.contains('is-open'), 'ketuk kartu membuka #m-kas-spotlight');
    click($('m-kas-spot-flip'));
    assert.ok(spot.querySelector('.m-per-prev-flip.is-flipped'), 'klik Balik Kartu memutar kartu 3D');
    click($('m-kas-spot-close'));
    assert.equal(spot.classList.contains('is-open'), false, 'Spotlight tertutup');

    // Swipe kiri merotasi urutan stack
    const beforeIds = Array.from(stack.querySelectorAll('.m-kas-stack-item')).map((el) => el.dataset.cardId);
    firePointer(w, stack, 'pointerdown', 280, 300, 7);
    firePointer(w, w, 'pointermove', 200, 302, 7);
    firePointer(w, w, 'pointermove', 140, 303, 7);
    firePointer(w, w, 'pointerup', 140, 303, 7);
    await new Promise((r) => setTimeout(r, 220));
    const afterIds = Array.from(stack.querySelectorAll('.m-kas-stack-item')).map((el) => el.dataset.cardId);
    assert.notDeepEqual(afterIds, beforeIds, 'swipe kiri merotasi kartu depan ke belakang');

    // Sub-tab Statistik: Pengeluaran merah vs Pemasukan biru, bebas transfer, tahun terkunci
    click($('m-kas-top-subtabs').querySelector('[data-kview="stats"]'));
    const statsPane = $('m-kas-pane-stats');
    assert.equal(statsPane.hidden, false, 'panel Statistik tampil');
    assert.ok(statsPane.textContent.includes('Rp 250.000'), 'Pengeluaran Statistik tidak menghitung transfer Rp 100.000');
    assert.ok(statsPane.querySelector('.m-fss-next-m')?.disabled === true || statsPane.querySelector('#m-fss-next-m')?.disabled === true, 'tombol bulan berikutnya terkunci di Des 2026');
    assert.ok(statsPane.querySelector('.m-fss-hm-grid, .rk-hm-grid'), 'Kalender Aktivitas Heatmap ter-render');

    // Switch filter ke Pemasukan biru
    const fltBtn = statsPane.querySelector('#m-fss-filter-btn');
    click(fltBtn);
    const inTab = $('m-sheet-stats-flt').querySelector('[data-ssf-tab="in"]');
    if (inTab) click(inTab);
    const applyBtn = $('m-sheet-stats-flt').querySelector('#m-ssf-apply');
    if (applyBtn) click(applyBtn);
    assert.ok(statsPane.textContent.includes('Rp 1.500.000'), 'Pemasukan Statistik menampilkan Rp 1.500.000 bebas transfer');

    // #m-fs-periode: tanpa teks "Saldo awal" di hub & daftar, shake 4 digit, kunci saldo saat edit
    w.openMobPeriodeSheet();
    const fsp = $('m-fs-periode');
    assert.ok(fsp && fsp.classList.contains('is-open'), '#m-fs-periode terbuka');
    assert.equal(/saldo\s*awal/i.test(fsp.querySelector('#m-fsp-view-hub').textContent), false, 'Hub & daftar kartu terdaftar tidak menampilkan teks "Saldo awal"');

    // Tambah kartu tanpa Nama Kartu & 4 Digit -> shake & diblokir
    click(fsp.querySelector('#m-fsp-hub-add'));
    fsp.querySelector('#m-fsp-alias').value = '';
    fsp.querySelector('#m-fsp-last4').value = '';
    click(fsp.querySelector('#m-fsp-next'));
    assert.equal(fsp.querySelector('#m-fsp-view-step1').hidden, false, 'validasi gagal tetap di Step 1');
    assert.ok(fsp.querySelector('#m-fsp-last4').closest('.m-fsp-field-cell').classList.contains('is-shaking'), '4 digit kosong memicu is-shaking');

    // Kembali ke Hub -> Edit kartu terdaftar -> Step 2 Saldo Awal terkunci
    click(fsp.querySelector('#m-fsp-back'));
    click(fsp.querySelector('[data-mfsp-card-id="c_jago"]'));
    click($('m-fsp-cact-edit'));
    assert.equal(fsp.querySelector('#m-fsp-next').hidden, true, 'tombol Lanjut ke Saldo Awal disembunyikan saat edit kartu terdaftar');
    assert.equal(fsp.querySelector('#m-fsp-cta').hidden, false, 'tombol Simpan Perubahan langsung tampil di Step 1 saat edit');
    fsp.querySelector('#m-fsp-alias').value = 'Kantong Baru';
    fire(fsp.querySelector('#m-fsp-alias'), 'input');
    click(fsp.querySelector('#m-fsp-cta'));
    const edited = w.S.cards.find((c) => c.id === 'c_jago');
    assert.equal(edited.alias, 'Kantong Baru', 'alias kartu berhasil diubah');
    assert.equal(edited.bal, 4000000, 'saldo awal kartu terdaftar tetap terkunci di 4.000.000');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('6. Tab Tagihan: 2 sub-tab, kalender terkunci tahun, coretan lunas, bayar kartu kurang shake, Daftar Tagihan tanpa harga awal', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_rich', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1111', bal: 1000000, active: true },
      { id: 'c_low', bankId: 'jago', tierId: 'jago-visa-fisik', alias: 'Jago Tipis', last4: '2222', bal: 50000, active: true },
    ],
    items: [
      { id: 601, name: 'WiFi Biznet', price: 375000, n: 1, unit: 'bulan', start: '2026-12-03', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 602, name: 'Listrik PLN', price: 450000, n: 1, unit: 'bulan', start: '2026-12-19', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ],
    paid: { '601|2026-12-03': 1 },
    real: { '601|2026-12-03': { tx: 'tx_wifi' } },
    tx: [{ id: 'tx_wifi', d: '2026-12-03', t: '-', amt: 375000, cat: 'Tagihan rutin', note: 'WiFi Biznet', cardId: 'c_rich', scheduleKey: '601|2026-12-03', billItemId: '601' }],
  });
  const { w, $, click, errs } = t;
  try {
    w.switchMobileTab('jadwal');
    const subBtns = Array.from($('m-jadwal-subnav').querySelectorAll('[data-mjsub]'));
    assert.deepEqual(subBtns.map((b) => b.getAttribute('data-mjsub')), ['list', 'manage'], 'hanya 2 sub-tab: Jadwal Tagihan & Daftar Tagihan');
    assert.equal($('m-jadwal-subnav').querySelector('[data-mjsub="add"]'), null, 'sub-tab + Tambah Item lama dihapus');

    // Bulan Des 2026 terkunci tidak bisa maju ke 2027
    assert.equal($('m-jad-next-m').disabled, true, 'navigasi bulan terkunci di Des 2026');

    // Kartu lunas punya kelas .is-paid
    const paidCard = $('m-jad-v2').querySelector('.m-jad-bcard[data-jcard="601|2026-12-03"]');
    assert.ok(paidCard && paidCard.classList.contains('is-paid'), 'kartu WiFi Biznet lunas memakai .is-paid');

    // Bayar tagihan 602 (450.000) dengan kartu kurang (c_low 50.000) -> tolak & shake, lalu pilih c_rich -> berhasil!
    const unpaidCard = $('m-jad-v2').querySelector('.m-jad-bcard[data-jcard="602|2026-12-19"]');
    click(unpaidCard);
    const billFs = $('m-fs-bill');
    assert.ok(billFs && billFs.classList.contains('is-open'), '#m-fs-bill terbuka');
    click(billFs.querySelector('#m-fs-bill-card-trigger'));
    const lowOpt = $('m-sheet-bill-cards').querySelector('[data-mfs-card="c_low"]');
    assert.ok(lowOpt, 'opsi kartu c_low tampil');
    click(lowOpt);
    click(billFs.querySelector('#m-fs-bill-pay'));
    assert.equal(Boolean(w.S.paid['602|2026-12-19']), false, 'tagihan tidak lunas jika saldo kartu kurang');
    assert.ok(billFs.querySelector('#m-fs-bill-card-trigger').classList.contains('is-shaking'), 'kartu bersaldo kurang memicu is-shaking');
    click(billFs.querySelector('#m-fs-bill-card-trigger'));
    const richOpt = $('m-sheet-bill-cards').querySelector('[data-mfs-card="c_rich"]');
    click(richOpt);
    click(billFs.querySelector('#m-fs-bill-pay'));
    assert.equal(w.S.paid['602|2026-12-19'], 1, 'S.paid tercatat 1');
    assert.ok(w.S.real['602|2026-12-19'] && w.S.real['602|2026-12-19'].tx, 'S.real menautkan objek { tx }');
    const payTx = w.kasLinked().tx.find((x) => x.scheduleKey === '602|2026-12-19');
    assert.ok(payTx && payTx.cardId === 'c_rich', 'P.tx mencatat cardId & scheduleKey');
    const richCard = w.S.cards.find((c) => c.id === 'c_rich');
    assert.equal(w.cardCurrentBal(richCard, 2026, w.kasLinked()), 1000000 - 375000 - 450000, 'saldo kartu berkurang akurat');

    // Sub-tab Daftar Tagihan tanpa nominal harga awal
    click($('m-jadwal-subnav').querySelector('[data-mjsub="manage"]'));
    const manageList = $('m-manage-items');
    assert.equal(/375\.000|450\.000/.test(manageList.textContent), false, 'Daftar Tagihan tidak menampilkan nominal harga awal');
    assert.ok(manageList.textContent.includes('WiFi Biznet'), 'Daftar Tagihan menampilkan nama tagihan');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('7. Pengaturan APK: tanpa kartu Pengingat Tagihan, Pratinjau PDF Multi-Kartu & Cadangan v2 6 opsi', async () => {
  const t = await freshApkBoot({
    cards: [
      { id: 'c_bca', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'BCA Utama', last4: '1111', bal: 3000000, active: true },
    ],
  });
  const { w, $, errs } = t;
  try {
    w.switchMobileTab('settings');
    assert.equal($('m-settings-rem-list'), null, 'kotak Pengingat Tagihan (#m-settings-rem-list) dihapus dari #m-tab-settings');
    assert.equal($('m-btn-mark-late'), null, 'tombol #m-btn-mark-late di kotak Pengingat Tagihan dihapus');
    assert.ok($('m-card-settings-acct') && $('m-card-settings-notif') && $('m-card-settings-backup') && $('m-card-report'), 'kartu Pengaturan inti tetap ada');

    const bkBtns = $('m-card-settings-backup').querySelectorAll('[data-mexp], #m-btn-bk-imp');
    assert.equal(bkBtns.length, 6, 'Cadangan & Ekspor v2 memiliki tepat 6 opsi seragam');

    const repHtml = $('m-report-preview').textContent;
    assert.ok(/Kartu/i.test(repHtml), 'Pratinjau PDF Multi-Kartu memuat Ringkasan Kartu & Tunai');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
