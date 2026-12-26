const assert = require('assert');
const { boot } = require('./ui.js');

(async () => {
  const t = boot();
  await t.ready();
  const { w, $, click, fire, errs } = t;
  const doc = w.document;
  const isoList = (it, y) => w.occ(it, y).map(w.isoD);

  // =========================================================================
  // 2. Desktop: nama tab menjadi "Kelola Item Tagihan"
  // =========================================================================
  w.setShellMode('browser');
  const itemTabBtn = doc.querySelector('#browser-shell .nav-btn[data-tab="item"]');
  const v2CssJs = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'css', 'v2-ui.css'), 'utf8');
  assert(!itemTabBtn || /#browser-shell\s+\.sidebar-nav\s+\.nav-btn\[data-tab="item"\][\s\S]*?display\s*:\s*none/i.test(v2CssJs), 'Tab item standalone Desktop disembunyikan lewat CSS v2-ui.css');
  const jadwalTabBtn = doc.querySelector('#browser-shell .nav-btn[data-tab="jadwal"]');
  assert(jadwalTabBtn, 'Tab Tagihan Desktop harus ada');
  assert.strictEqual(jadwalTabBtn.querySelector('.nav-label').textContent.trim(), 'Tagihan', 'Label tab jadwal Desktop harus "Tagihan"');
  const kelolaSubBtn = doc.querySelector('#p6-tagihan-bar [data-p6-sub="kelola"]');
  assert(kelolaSubBtn && kelolaSubBtn.textContent.trim() === 'Kelola Item Tagihan', 'Sub-tab kelola di Tagihan harus bernama "Kelola Item Tagihan"');

  // =========================================================================
  // Setup skenario waktu: today = 2026-12-01 (smEff = 11 / Des), item punya histori Nov lunas + Des aktif
  // =========================================================================
  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.smManual = false;
  w.S.startMonth = 11; // Des
  w.S.saldo = 5000000;

  // Item A: bulanan, punya 9 perubahan sebelumnya, tagihan Okt & Nov lunas, Des (2026-12-10) belum lunas
  const chNine = [
    { from: '2026-01-01', to: '2026-01-31', price: 105000, n: null, unit: null, cut: false },
    { from: '2026-02-01', to: '2026-02-28', price: 110000, n: null, unit: null, cut: false },
    { from: '2026-03-01', to: '2026-03-31', price: 115000, n: null, unit: null, cut: false },
    { from: '2026-04-01', to: '2026-04-30', price: 120000, n: null, unit: null, cut: false },
    { from: '2026-05-01', to: '2026-05-31', price: 125000, n: null, unit: null, cut: false },
    { from: '2026-06-01', to: '2026-06-30', price: 130000, n: null, unit: null, cut: false },
    { from: '2026-07-01', to: '2026-07-31', price: 135000, n: null, unit: null, cut: false },
    { from: '2026-08-01', to: '2026-08-31', price: 140000, n: null, unit: null, cut: false },
    { from: '2026-09-01', to: '2026-09-30', price: 145000, n: null, unit: null, cut: false },
  ];
  const itemA = { id: 701, name: 'Internet Rumah', price: 100000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Tagihan rutin', ch: chNine };
  // Item B: bulanan dengan 1 tagihan di Nov yg SUDAH lunas & sudah berhenti per Des (berhenti setelah Nov) -> hanya lunas di bulan sebelum sekarang
  const itemPastPaid = { id: 702, name: 'Kursus Nov', price: 250000, n: 1, unit: 'bulan', start: '2026-11-05', end: '2026-11-30', cnt: 0, cat: 'Tagihan rutin', ch: [] };
  // Item C: item aktif sepanjang tahun 2027 (test 12 bulan dropdown + aturan lunas)
  w.S.items = [itemA, itemPastPaid];
  w.S.paid = { '701|2026-10-10': 1, '701|2026-11-10': 1, '702|2026-11-05': 1 };
  w.S.skip = {};
  w.renderAll();

  // =========================================================================
  // 1.1 & 1.5 Desktop: Chip lunas sebelum waktu sekarang tetap hijau & tidak ada tombol Ubah di bawah item
  // =========================================================================
  w.tab('jadwal');
  const novChipA = doc.querySelector('#jadwal-tbody [data-chip-it="701"][data-chip-iso="2026-11-10"]');
  assert(novChipA, 'Desktop: tagihan lunas bulan lalu (Nov) harus tetap muncul');
  assert(novChipA.classList.contains('paid') && novChipA.classList.contains('past-paid'), 'Desktop: tagihan lunas bulan lalu harus memakai kelas hijau paid past-paid');

  const rowB = doc.querySelector('#jadwal-tbody tr[data-r="702"]');
  assert(rowB, 'Desktop: item yang sudah lunas di bulan sebelum sekarang tetap dirender');
  assert(rowB.classList.contains('done'), 'Desktop: item lunas di bulan sebelumnya tetap berstatus baris done (hijau)');
  assert(rowB.textContent.includes('Lunas semua'), 'Desktop: item lunas di bulan sebelumnya menampilkan lencana ✓ Lunas semua');
  assert(doc.querySelector('#jadwal-tbody [data-chip-it="702"][data-chip-iso="2026-11-05"]').classList.contains('paid'), 'Desktop: chip itemPastPaid di Nov tetap hijau');

  assert.strictEqual(doc.querySelectorAll('#jadwal-tbody .item-edit-link, #jadwal-tbody [data-pm-item]').length, 0, 'Desktop 1.5: tidak boleh ada tombol Ubah di bawah nama item pada tab Jadwal Tagihan');

  // =========================================================================
  // 1, 1.2, 1.4, 3, 4 Desktop: Klik chip Des (2026-12-10) -> Ubah harga / geser jadwal
  // =========================================================================
  const decChipA = doc.querySelector('#jadwal-tbody [data-chip-it="701"][data-chip-iso="2026-12-10"]');
  assert(decChipA, 'Desktop: chip Des 2026-12-10 harus ada');
  click(decChipA);
  click($('chip-popover').querySelector('[data-cp-act="edit"]'));
  assert(!$('modal-scenario').hidden, 'Modal Ubah Harga / Jadwal terbuka dari klik chip tanggal');

  // 1.2: Label "Pada Bulan" & dropdown hanya berisi bulan aktif yg belum dibayar ([11] = Des)
  const cpLabel = $('scen-editor-fields').querySelector('label[for="scen-month"]');
  assert(cpLabel && cpLabel.textContent.trim() === 'Pada Bulan', 'Desktop 1.2: label mode Harga berubah harus "Pada Bulan"');
  const cpMonthVals = Array.from($('scen-month').options).map((o) => +o.value);
  assert.deepStrictEqual(cpMonthVals, [11], 'Desktop 1.2: dropdown Pada Bulan hanya menampilkan bulan yg masih ada tagihan belum lunas (Des)');

  // 3: Pembatasan mode pada itemA (sudah ada yg lunas + hanya 1 bulan tersisa)
  assert.strictEqual(doc.querySelector('#scenario-cards-grid [data-scen="cycle"]').disabled, true, 'Desktop 3: Ganti siklus dinonaktifkan jika sudah ada tagihan lunas tahun ini');
  assert.strictEqual(doc.querySelector('#scenario-cards-grid [data-scen="temp_price"]').disabled, true, 'Desktop 3: Harga sementara dinonaktifkan jika hanya ada 1 bulan tagihan aktif tersisa');

  // 4: Live preview ada bagian "Yang berubah" & "Jadwal selanjutnya" dan terupdate saat input diubah
  $('scen-new-price').value = '220000';
  fire($('scen-new-price'), 'input');
  const prevDeskPrice = $('scen-preview').textContent;
  assert(prevDeskPrice.includes('Yang berubah') && prevDeskPrice.includes('Jadwal selanjutnya'), 'Desktop 4: Preview harus menampilkan Yang berubah dan Jadwal selanjutnya');
  assert(prevDeskPrice.includes('220.000'), 'Desktop 4: Preview harus menampilkan nominal baru 220.000 secara langsung');

  // 1: Geser tanggal 3x berturut-turut (10 -> 15 -> 20 -> 25) lalu reload/norm() -> harus tetap tersimpan!
  for (const targetDay of [15, 20, 25]) {
    if ($('modal-scenario').hidden) {
      const prevIso = targetDay === 15 ? '2026-12-10' : targetDay === 20 ? '2026-12-15' : '2026-12-20';
      click(doc.querySelector(`#jadwal-tbody [data-chip-it="701"][data-chip-iso="${prevIso}"]`));
      click($('chip-popover').querySelector('[data-cp-act="edit"]'));
    }
    click(doc.querySelector('#scenario-cards-grid [data-scen="shift"]'));
    const shOpts = Array.from($('scen-month').options).map((o) => +o.value);
    assert.deepStrictEqual(shOpts, [11], 'Desktop 1.4: dropdown Bulan pada Geser tanggal hanya menampilkan bulan belum dibayar');
    $('scen-shift-day').value = String(targetDay);
    fire($('scen-shift-day'), 'input');
    assert($('scen-preview').textContent.includes(targetDay + ' Des'), `Desktop 4: Preview geser tanggal menampilkan ${targetDay} Des`);
    click($('btn-save-scenario'));
    w.ALL = w.norm(w.ALL);
    w.S = w.ALL.data[2026];
    w.renderAll();
    assert(isoList(w.item(701), 2026).includes('2026-12-' + targetDay), `Desktop 1: geser tanggal ke ${targetDay} berhasil disimpan dan bertahan setelah norm()`);
  }

  // Item sudah semua lunas: mode harga/siklus/geser/berhenti disabled, otomatis fallback ke Atur manual
  w.openPm(702);
  for (const sc of ['change_price', 'temp_price', 'cycle', 'shift']) {
    assert.strictEqual(doc.querySelector(`#scenario-cards-grid [data-scen="${sc}"]`).disabled, true, `Desktop 3: mode ${sc} disabled saat semua tagihan lunas`);
  }
  assert.strictEqual(doc.querySelector('#scenario-cards-grid [data-scen="stop"]'), null, 'Desktop v2: mode stop dihapus');
  assert.strictEqual(w.BR_STATE.scenType, 'manual', 'Desktop 3: otomatis fallback ke mode manual bila semua tagihan lunas');
  click($('modal-scenario').querySelector('[data-close-modal="modal-scenario"]'));

  // 1.3: Uji tahun 2027 dengan Feb lunas & Mar..Des aktif -> Harga sementara tidak menampilkan Jan (lewat) / Feb (lunas)
  w.switchYear(2027);
  w.S.startMonth = 1; // Feb
  w.S.items = [
    { id: 703, name: 'Listrik', price: 300000, n: 1, unit: 'bulan', start: '2027-01-12', end: '', cnt: 0, cat: 'Tagihan rutin', ch: [] },
    { id: 704, name: 'Seminar Sekali', price: 450000, n: 1, unit: 'sekali', start: '2027-05-14', end: '', cnt: 0, cat: 'Lainnya', ch: [] },
  ];
  w.S.paid = { '703|2027-02-12': 1 };
  w.S.skip = {};
  w.renderAll();
  w.openPm(703);
  click(doc.querySelector('#scenario-cards-grid [data-scen="temp_price"]'));
  const tpFromVals = Array.from($('scen-month').options).map((o) => +o.value);
  const tpToVals = Array.from($('scen-month-end').options).map((o) => +o.value);
  assert(!tpFromVals.includes(0) && !tpFromVals.includes(1), 'Desktop 1.3: Dari Bulan Harga sementara tidak menampilkan Jan (lewat) maupun Feb (lunas)');
  assert(tpFromVals.includes(2) && tpFromVals.includes(11), 'Desktop 1.3: Dari Bulan menampilkan Mar..Des');
  assert.deepStrictEqual(tpToVals, tpFromVals, 'Desktop 1.3: Sampai Bulan juga hanya menampilkan bulan belum lunas');
  click($('modal-scenario').querySelector('[data-close-modal="modal-scenario"]'));

  // Item sekali: temp_price & stop disabled
  w.openPm(704);
  assert.strictEqual(doc.querySelector('#scenario-cards-grid [data-scen="temp_price"]').disabled, true, 'Desktop 3: Harga sementara disabled untuk item sekali');
  assert.strictEqual(doc.querySelector('#scenario-cards-grid [data-scen="stop"]'), null, 'Desktop v2: Berhenti bayar sudah dihapus');
  click($('modal-scenario').querySelector('[data-close-modal="modal-scenario"]'));

  // =========================================================================
  // APK MODE checks (1, 1.1, 1.2, 1.3, 1.4, 1.5, 3, 4)
  // =========================================================================
  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.smManual = false;
  w.S.startMonth = 11;
  w.S.items = [
    { id: 801, name: 'Gym APK', price: 200000, n: 1, unit: 'bulan', start: '2026-01-10', end: '', cnt: 0, cat: 'Kesehatan', ch: [] },
    { id: 802, name: 'Tagihan Nov Lunas', price: 180000, n: 1, unit: 'bulan', start: '2026-11-08', end: '2026-11-30', cnt: 0, cat: 'Tagihan rutin', ch: [] },
  ];
  w.S.paid = { '801|2026-11-10': 1, '802|2026-11-08': 1 };
  w.S.skip = {};

  w.setShellMode('mobile-app', true);
  w.switchMobileTab('jadwal');

  const gotoMobMonth = (mIdx) => {
    const listBtn = doc.querySelector('#m-jad-v2 [data-jmode="list"]');
    if (listBtn) click(listBtn);
    let guard = 15;
    while (guard-- > 0) {
      const p = doc.querySelector('#m-jad-prev-m');
      if (!p || p.disabled) break;
      click(p);
    }
    for (let i = 0; i < mIdx; i++) {
      const n = doc.querySelector('#m-jad-next-m');
      if (n && !n.disabled) click(n);
    }
  };

  // 1.5 APK: tombol Ubah per kartu di Jadwal Tagihan tidak ada
  assert.strictEqual(doc.querySelectorAll('#m-jad-v2 [data-medit-it]').length, 0, 'APK 1.5: tombol Ubah per kartu di Jadwal Tagihan harus dihapus');

  // 1.1 APK: tagihan lunas bulan sebelum sekarang tetap muncul (.is-paid)
  gotoMobMonth(10); // Nov 2026
  const mobPastCard = doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="801|2026-11-10"]');
  assert(mobPastCard && mobPastCard.classList.contains('is-paid'), 'APK 1.1: kartu lunas Nov tetap tampil dengan .is-paid');
  const mobCardPast = doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="802|2026-11-08"]');
  assert(mobCardPast && mobCardPast.classList.contains('is-paid'), 'APK 1.1: item yang hanya lunas di bulan sebelumnya tetap berstatus .is-paid');

  // Buka sheet Ubah Harga / Jadwal APK via klik kartu Desember (2026-12-10) -> #m-fs-bill -> #m-fsb-edit-sched
  gotoMobMonth(11); // Des 2026
  click(doc.querySelector('#m-jad-v2 .m-jad-bcard[data-jcard="801|2026-12-10"]'));
  click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
  assert($('m-sheet-scenario').classList.contains('open'), 'APK: sheet scenario terbuka lewat Detail Tagihan');

  // 1.2 APK: label "Pada Bulan" & dropdown hanya berisi Des (11)
  const mCpLbl = $('m-scen-fields').querySelector('label[for="m-sc-month"]');
  assert(mCpLbl && mCpLbl.textContent.trim() === 'Pada Bulan', 'APK 1.2: label Pada Bulan');
  assert.deepStrictEqual(Array.from($('m-sc-month').options).map((o) => +o.value), [11], 'APK 1.2: dropdown hanya berisi bulan aktif belum lunas');

  // 3 & 4 APK: cycle & temp_price disabled; preview terisi & terupdate
  assert.strictEqual(doc.querySelector('#m-scen-tabs [data-mscen="cycle"]').disabled, true, 'APK 3: cycle disabled saat ada tagihan lunas');
  assert.strictEqual(doc.querySelector('#m-scen-tabs [data-mscen="temp_price"]').disabled, true, 'APK 3: temp_price disabled saat tersisa 1 bulan aktif');
  $('m-sc-price').value = '275000';
  fire($('m-sc-price'), 'input');
  assert($('m-scen-preview').textContent.includes('Yang berubah') && $('m-scen-preview').textContent.includes('Jadwal selanjutnya') && $('m-scen-preview').textContent.includes('275.000'), 'APK 4: live preview menampilkan Yang berubah, Jadwal selanjutnya, dan nominal baru');

  // 1 APK: geser tanggal 2x berturut-turut (10 -> 14 -> 22)
  for (const dDay of [14, 22]) {
    if (!$('m-sheet-scenario').classList.contains('open')) {
      const pIso = dDay === 14 ? '2026-12-10' : '2026-12-14';
      gotoMobMonth(11);
      click(doc.querySelector(`#m-jad-v2 .m-jad-bcard[data-jcard="801|${pIso}"]`));
      click(doc.querySelector('#m-fs-bill #m-fs-bill-edit'));
    }
    click(doc.querySelector('#m-scen-tabs [data-mscen="shift"]'));
    assert.deepStrictEqual(Array.from($('m-sc-month').options).map((o) => +o.value), [11], 'APK 1.4: dropdown Bulan geser tanggal hanya berisi bulan belum lunas');
    $('m-sc-shift-day').value = String(dDay);
    fire($('m-sc-shift-day'), 'input');
    click($('m-btn-save-scen'));
    w.ALL = w.norm(w.ALL);
    w.S = w.ALL.data[2026];
    w.syncUI();
    assert(isoList(w.item(801), 2026).includes('2026-12-' + dDay), `APK 1: geser tanggal ke ${dDay} bertahan setelah norm()`);
  }

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK jadwal_scenario_ux: semua poin 1-4 Desktop + APK lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
