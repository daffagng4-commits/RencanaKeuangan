/**
 * Uji Unit & Integrasi JSDOM Fase 3 — Migrasi Penuh UI Proto Desktop (#browser-shell) ke Produksi.
 * Menguji 7 alur inti Desktop v2 tanpa side-store prototipe dan tanpa menyentuh #mobile-app-shell.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('../schedule/ui.js');

async function freshBoot() {
  const t = boot();
  await t.ready();
  t.w.__today = '2026-12-19';
  t.w.switchYear(2026);
  t.w.S.startMonth = 11;
  t.w.S.smManual = true;
  t.w.S.items = [];
  t.w.S.paid = {};
  t.w.S.skip = {};
  t.w.S.real = {};
  t.w.S.cards = [];
  t.w.S.saldo = 0;
  const P = t.w.kasLinked();
  if (P) P.tx = [];
  t.w.save();
  t.w.renderAll();
  return t;
}

test('1. Auth Gate Desktop (#p2-auth-desktop): tersembunyi lokal, aktif saat cloud tanpa sesi, onboarding akun baru', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    const gate = $('p2-auth-desktop');
    assert.ok(gate, '#p2-auth-desktop harus tersedia di DOM');
    assert.equal(gate.hidden, true, 'mode lokal/offline (!rkCloudActive) menyembunyikan #p2-auth-desktop');
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), false, 'html tidak boleh p2-logged-out saat offline');

    // Simulasi cloud aktif tanpa sesi login
    let authGoogleCalls = 0;
    w.SB_URL = 'https://example.supabase.co';
    w.SB_KEY = 'anon-key-test';
    w.supabase = { createClient: () => ({}) };
    w.sbUser = null;
    w.authGoogle = () => {
      authGoogleCalls++;
      return Promise.resolve({ ok: true });
    };
    assert.equal(typeof w.syncDesktopAuthGate, 'function', 'syncDesktopAuthGate harus tersedia');
    w.syncDesktopAuthGate();
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), true, 'cloud tanpa user mengaktifkan p2-logged-out');
    assert.equal(gate.hidden, false, '#p2-auth-desktop tampil saat cloud aktif tanpa sesi');

    const gBtn = $('p2-btn-google-desk');
    assert.ok(gBtn, 'tombol #p2-btn-google-desk harus ada');
    click(gBtn);
    assert.equal(authGoogleCalls, 1, 'klik #p2-btn-google-desk memanggil authGoogle() asli');

    // Login berhasil dengan akun baru kosong -> gate tutup & #yr-panel auto-buka onboarding
    const newUser = { id: 'u-desk-onb-1', email: 'test@gmail.com', user_metadata: { full_name: 'Daffa' } };
    w.sbUser = newUser;
    w.acctUI(newUser);
    assert.equal(gate.hidden, true, 'setelah login, #p2-auth-desktop tersembunyi');
    assert.equal(w.document.documentElement.classList.contains('p2-logged-out'), false, 'setelah login, p2-logged-out dilepas');
    await new Promise((r) => setTimeout(r, 120));
    assert.equal($('yr-panel').hidden, false, 'akun Google baru kosong otomatis membuka #yr-panel onboarding');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('2. Navigasi Desktop, peleburan Tagihan 3 sub-tab, toggle tema topbar, & notif 3-tingkat tanpa Lunas instan', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    const itemNavBtn = w.document.querySelector('#rk-nav .nav-btn[data-tab="item"]');
    const cssV2 = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'css', 'v2-ui.css'), 'utf8');
    assert.ok(!itemNavBtn || /#browser-shell\s+\.sidebar-nav\s+\.nav-btn\[data-tab="item"\][\s\S]*?display\s*:\s*none/i.test(cssV2), 'nav [data-tab="item"] disembunyikan lewat CSS v2-ui.css');
    const visibleMainBtns = Array.from(w.document.querySelectorAll('#rk-nav .nav-btn')).filter((b) => b.dataset.tab !== 'item');
    assert.equal(visibleMainBtns.length, 6, 'sidebar utama berisi 6 item navigasi aktif selain item');
    const kasNav = w.document.querySelector('#rk-nav .nav-btn[data-tab="kas"]');
    const jadNav = w.document.querySelector('#rk-nav .nav-btn[data-tab="jadwal"]');
    assert.equal(kasNav.querySelector('.nav-label').textContent.trim(), 'Kartu', 'tab kas dilabeli Kartu');
    assert.equal(jadNav.querySelector('.nav-label').textContent.trim(), 'Tagihan', 'tab jadwal dilabeli Tagihan');

    // Klik Tagihan -> #p6-tagihan-bar tampil dengan 3 sub-tab
    click(jadNav);
    const bar = $('p6-tagihan-bar');
    assert.ok(bar && !bar.hidden, '#p6-tagihan-bar tampil di tab Tagihan');
    assert.ok(bar.querySelector('[data-p6-sub="kalender"]'), 'sub-tab Kalender ada');
    assert.ok(bar.querySelector('[data-p6-sub="tabel"]'), 'sub-tab Tabel ada');
    assert.ok(bar.querySelector('[data-p6-sub="kelola"]'), 'sub-tab Kelola Item Tagihan ada');

    // Tombol tema 1-klik di topbar
    const themeBtn = $('p16-theme-btn');
    assert.ok(themeBtn && $('topbar-actions').contains(themeBtn), '#p16-theme-btn berada di #topbar-actions');

    // Popover notif tidak boleh punya tombol Lunas instan tanpa pilih kartu
    w.S.items = [
      { id: 101, name: 'Internet Rumah', price: 350000, n: 1, unit: 'bulan', start: '2026-12-18', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
      { id: 102, name: 'Spotify', price: 65000, n: 1, unit: 'bulan', start: '2026-12-19', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
      { id: 103, name: 'Listrik PLN', price: 250000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    w.renderAll();
    const np = $('desk-notif-list');
    assert.equal(np.querySelector('[data-dnotif-act="paid"]'), null, 'tombol Lunas instan dihapus dari #notif-popover');
    assert.ok(np.querySelector('[data-dnotif-act="skip"]'), 'tombol Lewati tersedia di #notif-popover');
    assert.ok(np.textContent.includes('Terlambat 1 hari'), 'status terlambat 3-tingkat tampil');
    assert.ok(np.textContent.includes('Hari ini'), 'status hari ini 3-tingkat tampil');
    assert.ok(np.textContent.includes('Besok'), 'status besok 3-tingkat tampil');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('3. #yr-panel: Tambah Debit + Tunai, validasi 4 digit shake, kunci Saldo Awal saat edit, tanpa label "Saldo awal"', async () => {
  const t = await freshBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.brOpenYrPanel();
    assert.equal($('yr-panel').hidden, false, '#yr-panel terbuka');

    // Tambah Debit BCA valid (verbatim #yr-panel memberi default '0000' jika last4 kosong)
    $('p11-yr-bank').value = 'bca';
    fire($('p11-yr-bank'), 'change');
    $('p11-yr-alias').value = 'Tabungan';
    $('p11-yr-bal').value = '2000000';
    fire($('p11-yr-bal'), 'input');
    $('p11-yr-last4').value = '9104';
    fire($('p11-yr-last4'), 'input');
    click($('p11-yr-add-btn'));

    // Tambah Tunai (Dompet) tanpa 4 digit
    $('p11-yr-bank').value = 'tunai';
    fire($('p11-yr-bank'), 'change');
    $('p11-yr-alias').value = 'Dompet Tunai';
    $('p11-yr-bal').value = '500000';
    fire($('p11-yr-bal'), 'input');
    click($('p11-yr-add-btn'));

    // Simpan perubahan #yr-panel
    click($('yr-done'));
    assert.equal($('yr-panel').hidden, true, '#yr-panel tertutup setelah simpan');
    assert.equal(w.S.cards.length, 2, '2 kartu tersimpan ke ALL.data[2026].cards');
    assert.equal(w.S.saldo, 2500000, 'S.saldo tersinkron via rkSyncYearSaldoFromCards = 2.500.000');

    // Buka kembali & edit kartu terdaftar -> Saldo Awal terkunci/tersembunyi
    w.brOpenYrPanel();
    assert.equal(/saldo\s*awal/i.test($('yr-sum').textContent), false, '#yr-sum tidak menampilkan teks "Saldo awal"');
    assert.equal(/saldo\s*awal/i.test($('p11-yr-list').textContent), false, '#p11-yr-list tidak menampilkan teks "Saldo awal"');

    const bcaCard = w.S.cards.find((c) => c.bankId === 'bca');
    click($('p11-yr-list').querySelector('[data-p11-yr-edit="' + bcaCard.id + '"]'));
    assert.equal($('p11-yr-bal-field').hidden, true, 'field Saldo Awal disembunyikan saat edit kartu terdaftar');
    assert.equal($('p11-yr-bal').disabled, true, 'input Saldo Awal disabled saat edit kartu terdaftar');

    $('p11-yr-alias').value = 'Tabungan Utama';
    fire($('p11-yr-alias'), 'input');
    click($('p11-yr-add-btn'));
    click($('yr-done'));

    const updated = w.S.cards.find((c) => c.id === bcaCard.id);
    assert.equal(updated.alias, 'Tabungan Utama', 'alias kartu berhasil diperbarui');
    assert.equal(updated.bal, 2000000, 'saldo awal kartu terdaftar tetap 2.000.000 tidak berubah');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('4. #kas-form: wajib Nama Transaksi, Auto Brand Logo strip, & tolak saldo kurang dengan shake', async () => {
  const t = await freshBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan Utama', last4: '9104', active: true, bal: 2000000 }),
      w.rkHydrateCard({ id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 100000 }),
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.tab('kas');
    w.renderAll();

    // Nama kosong -> shake & tolak
    $('kas-amount').value = '186000';
    fire($('kas-amount'), 'input');
    $('kas-note').value = '';
    click($('p13-kas-card-picker').querySelector('[data-p13-kas-cid="bca-1"]'));
    fire($('kas-form'), 'submit');
    assert.equal(w.kasLinked().tx.length, 0, 'submit tanpa Nama Transaksi ditolak');
    assert.ok($('kas-note').classList.contains('rk-input-error') || $('kas-note').classList.contains('rk-error-shake'), '#kas-note bergetar/invalid saat kosong');

    // Auto Brand Logo strip aktif saat ketik netflix.com & kategori tetap bisa diklik
    $('kas-note').value = 'netflix.com';
    fire($('kas-note'), 'input');
    const strip = $('dt-kas-brand-strip');
    assert.ok(strip && !strip.hidden && /Netflix/i.test(strip.textContent), '#dt-kas-brand-strip menampilkan logo Netflix');
    const pillBelanja = $('kas-cat-pills').querySelector('[data-kcat-opt="Belanja"]');
    assert.ok(pillBelanja, 'pill kategori bebas diklik');
    click(pillBelanja);
    assert.equal(w.BR_STATE.kasCat, 'Belanja', 'kategori tetap bebas dipilih user');

    // BCA saldo cukup (masih terpilih dari klik pertama) -> tersimpan dengan brandOnlineDomain & note bersih
    const bcaPick = $('p13-kas-card-picker').querySelector('[data-p13-kas-cid="bca-1"]');
    if (bcaPick && bcaPick.getAttribute('aria-pressed') !== 'true' && !bcaPick.classList.contains('is-selected') && !bcaPick.classList.contains('is-active')) {
      click(bcaPick);
    }
    fire($('kas-form'), 'submit');
    const P = w.kasLinked();
    assert.equal(P.tx.length, 1, 'transaksi valid tersimpan');
    assert.match(P.tx[0].note, /^netflix$/i, 'ekstensi .com dirapikan menjadi netflix: ' + P.tx[0].note);
    assert.equal(P.tx[0].brandOnlineDomain, 'netflix.com', 'brandOnlineDomain tersimpan');
    assert.equal(P.tx[0].cardId, 'bca-1', 'cardId tersimpan sesuai pilihan');
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), 1814000, 'saldo BCA berkurang tepat 186.000');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('5. Pindah Saldo Antar Kartu (#p10-transfer-modal): tolak saldo kurang, buat 3 leg, rollback penuh', async () => {
  const t = await freshBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan Utama', last4: '9104', active: true, bal: 2000000 }),
      w.rkHydrateCard({ id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 500000 }),
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.tab('kas');
    w.renderAll();

    click($('p10-btn-transfer'));
    assert.equal($('p10-transfer-modal').hidden, false, '#p10-transfer-modal terbuka');

    // Nominal melebihi saldo kartu asal -> tolak
    $('p10-trf-amt').value = '2500000';
    fire($('p10-trf-amt'), 'input');
    fire($('p10-trf-form'), 'submit');
    assert.equal(w.kasLinked().tx.length, 0, 'transfer melebihi saldo ditolak');
    assert.equal($('p10-trf-err').hidden, false, 'pesan error saldo kurang tampil');

    // Transfer valid Rp 300.000 + admin Rp 2.500
    $('p10-trf-amt').value = '300000';
    fire($('p10-trf-amt'), 'input');
    click($('p10-trf-fee-btn'));
    click($('p10-transfer-modal').querySelector('[data-p10-trf-chip="2500"]'));
    fire($('p10-trf-form'), 'submit');

    const P = w.kasLinked();
    assert.equal(P.tx.length, 3, 'transfer + admin menciptakan 3 leg (out, in, fee)');
    const sum = w.kasSum(w.kasRows(P));
    assert.equal(sum.i, 0, 'pindah saldo tidak dihitung sebagai pemasukan');
    assert.equal(sum.o, 2500, 'hanya biaya admin Rp 2.500 yang dihitung sebagai pengeluaran');
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), 1697500, 'saldo asal berkurang 302.500');
    assert.equal(w.cardCurrentBal(w.S.cards[1], 2026, P), 800000, 'saldo tujuan bertambah 300.000');

    // Rollback lewat modal Detail Pindah Saldo
    const outTx = P.tx.find((x) => x.transferRole === 'out');
    w.p10OpenTransferDetailModal(outTx.id);
    assert.equal($('p10-trf-detail-modal').hidden, false, '#p10-trf-detail-modal terbuka');
    click($('p10-trf-det-rollback'));
    assert.equal(P.tx.length, 0, 'ke-3 leg transfer terhapus setelah rollback');
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), 2000000, 'saldo asal kembali 2.000.000');
    assert.equal(w.cardCurrentBal(w.S.cards[1], 2026, P), 500000, 'saldo tujuan kembali 500.000');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('6. Modal Pilih Sumber Dana Tagihan (#p12-pay-modal): tolak saldo kurang, bayar tertaut, & batal lunas refund', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan Utama', last4: '9104', active: true, bal: 2000000 }),
      w.rkHydrateCard({ id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 500000 }),
    ];
    w.S.items = [
      { id: 9001, name: 'Biznet Home', price: 600000, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.matchMedia = (q) => ({ matches: /prefers-reduced-motion/.test(q), media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
    w.tab('rincian');
    w.renderAll();

    const payBtn = $('upcoming-bills-list').querySelector('[data-br-paid="9001|2026-12-20"]');
    assert.ok(payBtn, 'tombol Bayar tampil di Jadwal Tagihan Terdekat');
    click(payBtn);
    assert.equal($('p12-pay-modal').hidden, false, '#p12-pay-modal terbuka');

    // Pilih kartu saldo kurang -> tombol konfirmasi ditolak / shake
    click($('p12-pay-card-list').querySelector('[data-p12-cid="tunai-1"]'));
    click($('p12-pay-confirm'));
    assert.equal(Boolean(w.S.paid['9001|2026-12-20']), false, 'tagihan tidak lunas jika saldo kartu kurang');

    // Pilih BCA -> lunas + tx tertaut
    click($('p12-pay-card-list').querySelector('[data-p12-cid="bca-1"]'));
    click($('p12-pay-confirm'));
    assert.equal(w.S.paid['9001|2026-12-20'], 1, 'tagihan ditandai lunas');
    const P = w.kasLinked();
    const realEntry = w.S.real['9001|2026-12-20'];
    assert.ok(realEntry && realEntry.tx, 'S.real tertaut ke tx realisasi');
    const tx = P.tx.find((x) => x.id === realEntry.tx);
    assert.ok(tx && tx.cardId === 'bca-1' && tx.scheduleKey === '9001|2026-12-20', 'metadata bill & cardId tersimpan di P.tx');
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), 1400000, 'saldo BCA berkurang 600.000');

    // Batal lunas dari Kalender -> tx terhapus & saldo kembali
    w.tab('jadwal');
    const calBtn = $('p6-cal-pane').querySelector('[data-p6-day="2026-12-20"]');
    if (calBtn) click(calBtn);
    const revokeBtn = $('p6-cal-pane').querySelector('[data-p6-pay="9001|2026-12-20"]');
    assert.ok(revokeBtn, 'tombol Batal Lunas ada di panel detail Kalender');
    click(revokeBtn);
    assert.equal(Boolean(w.S.paid['9001|2026-12-20']), false, 'status lunas dibatalkan');
    assert.equal(Boolean(w.S.real['9001|2026-12-20']), false, 'S.real dihapus');
    assert.equal(P.tx.length, 0, 'transaksi realisasi dihapus');
    assert.equal(w.cardCurrentBal(w.S.cards[0], 2026, P), 2000000, 'saldo BCA kembali 2.000.000');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('7. #modal-scenario tanpa stop/"Harga awal", #modal-report tabel multi-kartu, & #modal-backup 6 baris seragam', async () => {
  const t = await freshBoot();
  const { w, $, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', active: true, bal: 2000000 }),
    ];
    w.S.items = [
      { id: 777, name: 'Biznet', price: 350000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.renderAll();

    // Modal skenario tanpa stop & tanpa "Harga awal"
    w.openPm(777, '2026-12-10');
    assert.equal($('modal-scenario').hidden, false, '#modal-scenario terbuka');
    assert.equal($('scenario-cards-grid').querySelector('[data-scen="stop"]'), null, 'mode stop/Berhenti bayar tidak boleh ada');
    assert.equal(/harga\s*awal/i.test($('modal-scenario').textContent), false, '#modal-scenario tanpa teks "Harga awal"');
    w.tab('item');
    assert.equal(/harga\s*awal/i.test($('manage-items-list').textContent), false, '#manage-items-list tanpa teks "Harga awal"');

    // Modal laporan menampilkan tabel multi-kolom .p18-rep-tbl termasuk RINGKASAN KARTU & TUNAI
    w.openRepModal('m');
    assert.equal($('modal-report').hidden, false, '#modal-report terbuka');
    assert.ok($('modal-report').querySelector('table.p18-rep-tbl'), '#modal-report merender tabel .p18-rep-tbl');
    assert.ok($('modal-report').textContent.includes('RINGKASAN KARTU & TUNAI'), 'tabel RINGKASAN KARTU & TUNAI tampil');

    // Modal backup menampilkan 6 aksi seragam
    w.brOpenModal('modal-backup');
    assert.equal($('modal-backup').hidden, false, '#modal-backup terbuka');
    for (const ex of ['json', 'tx', 'items', 'bulan', 'ics']) {
      assert.ok($('modal-backup').querySelector('[data-ex="' + ex + '"]'), 'baris ekspor ' + ex + ' ada');
    }
    assert.ok($('modal-backup').querySelector('#btn-bk-imp'), 'baris impor #btn-bk-imp ada');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('8. Kelola Item Tagihan: tanpa nominal harga awal, logo brand & nama bersih, 8 kategori termasuk Belanja', async () => {
  const t = await freshBoot();
  const { w, $, errs } = t;
  try {
    w.S.items = [
      { id: 910, name: 'netflix.com', price: 186000, n: 1, unit: 'bulan', start: '2026-01-05', end: '', cnt: 0, cat: 'Hiburan', brandMode: 'auto', brandOnlineDomain: 'netflix.com', ch: [] },
    ];
    w.save();
    w.tab('item');
    w.renderAll();

    const listEl = $('manage-items-list');
    assert.ok(listEl, '#manage-items-list harus ada');
    assert.match(listEl.textContent, /netflix/i, 'nama brand dibersihkan menjadi Netflix');
    assert.ok(listEl.querySelector('.rk-brand-logo'), 'ikon brand .rk-brand-logo ter-render di #manage-items-list');
    assert.equal(listEl.textContent.includes('186.000'), false, 'nominal harga awal tidak boleh tampil di #manage-items-list');
    assert.equal(listEl.querySelectorAll('.upcoming-right > strong.mono').length, 0, 'elemen strong.mono harga awal harus dihapus');
    const itemCats = Array.from($('item-cat-pills').querySelectorAll('[data-icat-opt]')).map((b) => b.getAttribute('data-icat-opt'));
    assert.equal(itemCats.length, 8, 'pilihan kategori item harus 8 kategori');
    assert.ok(itemCats.includes('Belanja'), 'kategori Belanja tersedia di Kelola Item');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('9. #modal-scenario 4 mode Desktop & #m-scen-active-rules APK: baca from/to/price/dates/mv/siklus kanonik tanpa Rp 0 & hapus memicu occ()', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    const it = {
      id: 920,
      name: 'Biznet Home',
      price: 350000,
      n: 1,
      unit: 'bulan',
      start: '2026-01-10',
      end: '',
      cnt: 0,
      cat: 'Tagihan rutin',
      ch: [
        { from: '2026-07-01', to: '', price: 420000 },
        { from: '2026-08-01', to: '2026-09-30', price: 299000 },
        { dates: ['2026-10-15'], price: 250000 },
        { mv: { '2026-12-10': '2026-12-18' } },
        { from: '2026-06-01', n: 2, unit: 'bulan', anchor: '2026-06-05' },
      ],
    };
    w.S.items = [it];
    w.save();
    w.renderAll();

    // Desktop: 4 mode tanpa stop & tanpa "Harga awal"
    w.openPm(920, '2026-12-18');
    assert.equal($('modal-scenario').hidden, false, '#modal-scenario Desktop terbuka');
    assert.equal($('scenario-cards-grid').querySelector('[data-scen="stop"]'), null, 'Desktop tanpa mode stop');
    assert.equal(/harga\s*awal/i.test($('modal-scenario').textContent), false, 'Desktop tanpa label "Harga awal"');
    $('modal-scenario').hidden = true;

    // APK: aturan aktif kanonik di #m-scen-active-rules
    w.setShellMode('mobile-app');
    w.renderAll();
    w.openMobScenarioSheet(it, '2026-12-18');
    const rulesEl = $('m-scen-active-rules');
    assert.ok(rulesEl, '#m-scen-active-rules harus ada di APK');
    const txt = rulesEl.textContent;
    assert.equal(txt.includes('Rp 0'), false, 'tidak boleh tampil Rp 0 pada aturan aktif: ' + txt);
    assert.ok(txt.includes('420.000'), 'menampilkan harga baru 420.000: ' + txt);
    assert.ok(txt.includes('299.000') && txt.includes('250.000'), 'menampilkan harga sementara 299.000 & 250.000: ' + txt);
    assert.ok(/10 Des.*18 Des 2026/.test(txt), 'menampilkan geser tanggal 10 Des -> 18 Des: ' + txt);
    assert.ok(txt.includes('tiap 2 bulan'), 'menampilkan ganti siklus tiap 2 bulan: ' + txt);

    const delMvBtn = Array.from(rulesEl.querySelectorAll('[data-apk-scen-del]')).find((b) => /mv/i.test(b.getAttribute('data-apk-scen-del') || ''));
    assert.ok(delMvBtn, 'tombol hapus aturan geser tanggal tersedia');
    click(delMvBtn);
    const occAfter = w.occ(w.item(920), 2026).map(w.isoD);
    assert.ok(occAfter.includes('2026-12-10') || occAfter.includes('2026-12-05'), 'setelah aturan mv dihapus, jadwal langsung ter-update tanpa tanggal 2026-12-18');
    assert.equal(occAfter.includes('2026-12-18'), false, 'tanggal geseran 2026-12-18 sudah hilang dari occ()');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('10. Rincian: Verdelo Uang Masuk & Keluar, Obolo Jadwal Tagihan Terdekat, & label KPI pendek', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', active: true, bal: 6000000 }),
      w.rkHydrateCard({ id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 500000 }),
    ];
    w.S.items = [
      { id: 930, name: 'Spotify', price: 71500, n: 1, unit: 'bulan', start: '2026-12-20', end: '', cnt: 0, cat: 'Hiburan', ch: [] },
    ];
    const P = w.kasLinked();
    P.tx = [
      { id: 't_inc', d: '2026-12-05', t: '+', amt: 5000000, cat: 'Gaji', note: 'Gaji', cardId: 'bca-1' },
      { id: 't_exp', d: '2026-12-10', t: '-', amt: 400000, cat: 'Belanja', note: 'Belanja', cardId: 'bca-1' },
    ];
    w.rkCreateTransferPair({ fromCardId: 'bca-1', toCardId: 'tunai-1', amount: 300000, adminFee: 2500, date: '2026-12-12', note: 'Topup', year: 2026 });
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.matchMedia = (q) => ({ matches: /prefers-reduced-motion/.test(q), media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
    w.tab('rincian');
    w.renderAll();

    const bentoTop = $('p7-bento-top');
    const mioCard = bentoTop && bentoTop.querySelector('.p4-mio-card');
    assert.ok(mioCard, '.p4-mio-card harus berada di dalam #p7-bento-top');
    assert.ok(mioCard.textContent.includes('Uang Masuk & Keluar'), 'judul kartu Verdelo tampil');
    assert.equal($('p4-val-inc').textContent.trim(), 'Rp 5.000.000', 'pemasukan mengabaikan transfer');
    assert.equal($('p4-val-exp').textContent.trim(), 'Rp 402.500', 'pengeluaran menghitung biaya admin tapi mengabaikan pokok transfer');

    click(mioCard.querySelector('[data-p4-range="6m"]'));
    assert.equal(mioCard.querySelectorAll('.p4-mio-col').length, 6, 'filter 6 Bulan merender 6 kolom');
    click(mioCard.querySelector('[data-p4-range="year"]'));
    assert.equal(mioCard.querySelectorAll('.p4-mio-col').length, 12, 'filter Tahun merender 12 kolom');
    click(mioCard.querySelector('[data-p4-range="quarter"]'));

    const upCard = $('upcoming-bills-list').closest('.card');
    assert.ok(upCard.classList.contains('p5-up-card'), 'kartu Jadwal Tagihan Terdekat memakai kelas .p5-up-card');
    assert.ok(upCard.querySelector('.p5-up-row .p5-up-cal'), 'baris Obolo memakai kalender .p5-up-cal');
    assert.ok(upCard.textContent.includes('Spotify'), 'Spotify muncul di tagihan terdekat');
    assert.ok($('p5-up-foot'), 'footer 7 hari #p5-up-foot tampil');
    click(upCard.querySelector('.p5-up-pay'));
    assert.equal($('p12-pay-modal').hidden, false, 'klik tombol Bayar Obolo membuka #p12-pay-modal');

    assert.equal($('metric-end-lbl').textContent.trim(), 'Saldo akhir Des (inc tagihan)', 'label KPI akhir tahun pendek');
    assert.equal($('metric-daily-lbl').textContent.trim(), 'Jatah harian', 'label KPI jatah harian pendek');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('11. Kartu: 9 kategori pengeluaran, logo brand transaksi, & badge sidebar X utang', async () => {
  const t = await freshBoot();
  const { w, $, click, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', active: true, bal: 2000000 }),
    ];
    const P = w.kasLinked();
    P.tx = [
      { id: 't_nf', d: '2026-12-10', t: '-', amt: 186000, cat: 'Hiburan', note: 'Netflix', brandMode: 'auto', brandOnlineDomain: 'netflix.com', cardId: 'bca-1' },
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.tab('kas');
    w.renderAll();

    click(w.document.querySelector('#browser-shell [data-kas-type="out"]'));
    const outCats = Array.from($('kas-cat-pills').querySelectorAll('[data-kcat-opt]')).map((b) => b.getAttribute('data-kcat-opt'));
    assert.deepStrictEqual(outCats, ['Makanan', 'Transport', 'Belanja', 'Tagihan rutin', 'Investasi', 'Kesehatan', 'Hiburan', 'Penginapan', 'Lainnya'], '9 kategori pengeluaran lengkap');

    assert.equal($('nav-badge-kas').hidden, false, 'badge sidebar Kartu tampil saat ada 1 transaksi');
    assert.equal($('nav-badge-kas').textContent.trim(), '1 tx', 'verbatim shell.js menampilkan "1 tx" saat 0 utang');

    P.tx.push({ id: 'd_1', d: '2026-12-11', t: '+', amt: 300000, cat: 'Utang', note: 'Dina · Saya berutang', debt: true, debtKind: 'utang', debtName: 'Dina', cardId: 'bca-1' });
    w.renderAll();
    assert.equal($('nav-badge-kas').hidden, false, 'badge sidebar Kartu tampil saat ada utang aktif');
    assert.equal($('nav-badge-kas').textContent.trim(), '1 utang', 'badge sidebar Kartu menampilkan "1 utang"');

    assert.ok($('kas-history-list').querySelector('.rk-brand-logo'), 'logo brand tampil di #kas-history-list');
    assert.ok($('p10-cards-grid').querySelector('.p10-card-txs .rk-brand-logo'), 'logo brand tampil di riwayat mini kartu');
    w.tab('rincian');
    assert.ok($('recent-tx-groups').querySelector('.rk-brand-logo'), 'logo brand tampil di #recent-tx-groups');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('12. #p10-transfer-modal: input tanggal native #p10-trf-date mengalir ke transaksi transfer', async () => {
  const t = await freshBoot();
  const { w, $, click, fire, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'bca-1', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Tabungan', last4: '9104', active: true, bal: 2000000 }),
      w.rkHydrateCard({ id: 'tunai-1', bankId: 'tunai', tierId: 'tunai-dompet', alias: 'Dompet Tunai', active: true, bal: 500000 }),
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.tab('kas');
    w.renderAll();

    click($('p10-btn-transfer'));
    const dateIn = $('p10-trf-date');
    const dateTrig = $('p10-trf-date-trigger');
    const calPop = $('p10-trf-cal-popover');
    assert.ok(dateIn, 'input tanggal tersembunyi #p10-trf-date tersedia');
    assert.equal(dateIn.type, 'hidden', '#p10-trf-date bertipe hidden (kalender kustom Indonesia)');
    assert.equal($('p10-transfer-modal').querySelectorAll('input[type="date"]').length, 0, '0 <input type="date"> di #p10-transfer-modal');
    assert.equal(dateIn.value, '2026-12-19', 'nilai tanggal default 2026-12-19');
    click(dateTrig);
    assert.ok(calPop && calPop.classList.contains('open'), 'popover kalender transfer terbuka');
    assert.match(calPop.textContent, /Min.*Sen.*Sel.*Rab.*Kam.*Jum.*Sab/, 'header hari Bahasa Indonesia');
    const d15Btn = calPop.querySelector('[data-ptcal-d="2026-12-15"]');
    assert.ok(d15Btn, 'tombol tanggal 2026-12-15 tersedia');
    click(d15Btn);
    assert.equal(dateIn.value, '2026-12-15', 'memilih 2026-12-15 memperbarui #p10-trf-date');
    $('p10-trf-amt').value = '100000';
    fire($('p10-trf-amt'), 'input');
    fire($('p10-trf-form'), 'submit');
    const txs = w.kasLinked().tx;
    assert.ok(txs.length >= 2, 'transfer tersimpan');
    assert.ok(txs.every((x) => x.d === '2026-12-15'), 'seluruh leg transfer tersimpan pada tanggal 2026-12-15');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});

test('13. Pratinjau modal laporan multi-kartu: NAMA TRANSAKSI + KARTU / DOMPET tanpa mutasi repData()', async () => {
  const t = await freshBoot();
  const { w, $, errs } = t;
  try {
    w.S.cards = [
      w.rkHydrateCard({ id: 'mnd-1', bankId: 'mandiri', tierId: 'mandiri-visa-platinum', alias: 'Debit Utama', last4: '4820', active: true, bal: 5000000 }),
    ];
    const P = w.kasLinked();
    P.tx = [
      { id: 't_rep', d: '2026-12-10', t: '-', amt: 150000, cat: 'Belanja', note: 'Indomaret', cardId: 'mnd-1' },
    ];
    w.rkSyncYearSaldoFromCards(2026);
    w.save();
    w.renderAll();

    w.openRepModal('m');
    const html = $('modal-report').textContent;
    assert.ok(html.includes('NAMA TRANSAKSI'), 'kolom NAMA TRANSAKSI tampil di pratinjau modal');
    assert.ok(html.includes('KARTU / DOMPET'), 'kolom KARTU / DOMPET tampil di pratinjau modal');
    assert.ok(html.includes('Debit Utama'), 'nama kartu Debit Utama tampil di pratinjau modal');
    const rawTxTbl = w.repData('m').tables.find((tb) => tb.head === 'RINCIAN TRANSAKSI & PEMBAYARAN TAGIHAN');
    assert.ok(rawTxTbl && rawTxTbl.cols.some((c) => /NAMA TRANSAKSI/i.test(c.t)) && rawTxTbl.cols.some((c) => /KARTU \/ DOMPET/i.test(c.t)), 'tabel multi-kartu p18BuildMultiCardReport tersedia di repData()');
    assert.equal(errs.length, 0, 'tanpa error JS: ' + errs.join('; '));
  } finally {
    w.close();
  }
});
