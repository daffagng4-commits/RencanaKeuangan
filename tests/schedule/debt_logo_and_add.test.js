const assert = require('assert');
const fs = require('fs');
const path = require('path');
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

  w.__today = '2026-12-01';
  w.switchYear(2026);
  w.S.startMonth = 11;
  w.S.saldo = 5000000;
  w.S.cards = [w.rkHydrateCard({ id: 'c_debt_t', bankId: 'bca', tierId: 'bca-gpn-platinum', alias: 'Utama', last4: '9104', bal: 5000000, active: true })];
  w.S.items = [];
  w.S.paid = {};
  w.S.skip = {};
  const P = w.kasLinked();
  P.tx = [
    { id: 'd_u1', d: '2026-12-01', t: '+', amt: 500000, cat: 'Utang', note: 'Saya berhutang ke Budi', debt: 1, debtKind: 'utang', debtName: 'Budi' },
    { id: 'd_p1', d: '2026-12-01', t: '-', amt: 600000, cat: 'Piutang', note: 'Mamah berhutang ke saya', debt: 1, debtKind: 'piutang', debtName: 'Mamah' },
  ];
  w.sbUser = null;
  w.renderAll();

  // 1. BR_CAT_META & MOB_CAT_META punya logo Utang & Piutang yang identik dan berbeda dari Gaji / Tagihan rutin
  for (const key of ['Utang', 'Piutang', 'Bayar Utang', 'Terima Piutang']) {
    const bm = w.BR_CAT_META[key];
    const mm = w.MOB_CAT_META[key];
    assert(bm && bm.hex && Array.isArray(bm.grad) && bm.svg, `BR_CAT_META harus punya "${key}"`);
    assert.deepStrictEqual(mm, bm, `MOB_CAT_META["${key}"] harus identik dengan BR_CAT_META["${key}"]`);
    assert.notStrictEqual(bm.svg, w.BR_CAT_META.Gaji.svg, `Logo "${key}" tidak boleh memakai logo Gaji`);
    assert.notStrictEqual(bm.svg, w.BR_CAT_META['Tagihan rutin'].svg, `Logo "${key}" tidak boleh memakai logo Tagihan rutin`);
  }

  // 2. Desktop: logo seragam di semua card & tidak ada checkbox #kas-is-debt di Pengeluaran/Pemasukan
  w.setShellMode('browser');
  assert.strictEqual($('kas-is-debt'), null, 'Checkbox #kas-is-debt harus dihapus dari Pengeluaran/Pemasukan Desktop');

  const debtTabDesk = doc.querySelector('#browser-shell [data-kas-type="debt"]');
  assert(debtTabDesk, 'Sub-tab ke-3 Utang / Piutang harus ada di Desktop');

  const debtTitlesDesk = Array.from(doc.querySelectorAll('#debt-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(debtTitlesDesk.includes('Utang') && debtTitlesDesk.includes('Piutang'), '#debt-list harus memakai logo Utang dan Piutang');
  assert(!debtTitlesDesk.includes('Gaji'), '#debt-list tidak boleh lagi memakai logo Gaji');

  const histTitlesDesk = Array.from(doc.querySelectorAll('#kas-history-list .cat-logo')).map((el) => el.getAttribute('title'));
  assert(histTitlesDesk.includes('Utang') && histTitlesDesk.includes('Piutang'), '#kas-history-list harus memakai logo Utang/Piutang');

  const recentTitlesDesk = Array.from(doc.querySelectorAll('#recent-tx-groups .cat-logo')).map((el) => el.getAttribute('title'));
  assert(recentTitlesDesk.includes('Utang') && recentTitlesDesk.includes('Piutang'), '#recent-tx-groups harus memakai logo Utang/Piutang');

  // 3. Desktop: masuk sub-tab Utang / Piutang -> 4 label mudah dipahami, kategori & keterangan tersembunyi, nama orang tetap ada
  click(debtTabDesk);
  assert.strictEqual(w.BR_STATE.kasType, 'debt', 'BR_STATE.kasType harus "debt"');
  assert.strictEqual($('kas-cat-field').hidden, true, 'Logo kategori disembunyikan di mode Utang / Piutang Desktop');
  assert.strictEqual($('kas-note-wrap').hidden, true, 'Kolom Keterangan disembunyikan di mode Utang / Piutang Desktop');
  assert.strictEqual($('kas-debt-top').hidden, false, 'Panel Jenis Utang/Piutang tampil di Desktop');
  assert.strictEqual($('kas-debt-person-wrap').hidden, false, 'Kolom Nama Orang tetap tersedia di mode Utang / Piutang Desktop');

  const deskKindLabels = Array.from($('kas-debt-kind').options).map((o) => o.textContent.trim());
  assert.deepStrictEqual(deskKindLabels, [
    'Saya berhutang ke orang lain',
    'Orang lain berhutang ke saya',
    'Saya membayar hutang ke orang lain',
    'Orang lain membayar hutang ke saya',
  ], '4 opsi Jenis di Desktop harus memakai kalimat jelas');

  // Pada mode bayar-utang ("Saya membayar hutang ke orang lain"), list Utang Aktif (Budi) tampil & bisa diklik
  assert.strictEqual($('kas-debt-active-wrap').hidden, true, 'List aktif tersembunyi pada mode utang baru');
  $('kas-debt-kind').value = 'bayar-utang';
  fire($('kas-debt-kind'), 'change');
  assert.strictEqual($('kas-debt-active-wrap').hidden, false, 'List Utang & Piutang Aktif tampil saat memilih Saya membayar hutang ke orang lain');
  const pickBudiDesk = doc.querySelector('#kas-debt-active-list [data-kdebt-pick="Budi"]');
  assert(pickBudiDesk, 'Pill Budi tampil di list Utang & Piutang Aktif');
  click(pickBudiDesk);
  assert.strictEqual($('kas-debt-person').value, 'Budi', 'Klik pill di list mengisi Nama Orang');

  // Mode bayar-piutang ("Orang lain membayar hutang ke saya") menampilkan Mamah
  $('kas-debt-kind').value = 'bayar-piutang';
  fire($('kas-debt-kind'), 'change');
  assert(doc.querySelector('#kas-debt-active-list [data-kdebt-pick="Mamah"]'), 'Pill Mamah tampil saat memilih Orang lain membayar hutang ke saya');

  // Klik tombol + Tambah header & tombol Tambah per baris
  click($('btn-debt-new'));
  assert.strictEqual(w.BR_STATE.kasType, 'debt', 'Klik + Tambah header membuka sub-tab Utang / Piutang');
  assert.strictEqual($('kas-debt-kind').value, 'utang', 'Klik + Tambah memilih "Saya berhutang ke orang lain"');

  const addMamahDesk = doc.querySelector('#debt-list [data-debt-add="Mamah"][data-dk="piutang"]');
  click(addMamahDesk);
  assert.strictEqual(w.BR_STATE.kasType, 'debt', 'Tambah piutang Mamah membuka sub-tab Utang / Piutang');
  assert.strictEqual($('kas-debt-kind').value, 'piutang', 'Jenis otomatis "Orang lain berhutang ke saya"');
  assert.strictEqual($('kas-debt-person').value, 'Mamah', 'Nama otomatis Mamah');
  $('kas-amount').value = '200000';
  fire($('kas-amount'), 'input');
  const kCardD = doc.querySelector('#p13-kas-card-picker [data-p13-kas-cid]:not([disabled])');
  if (kCardD && !kCardD.classList.contains('is-selected') && kCardD.getAttribute('aria-checked') !== 'true') click(kCardD);
  $('kas-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  assert($('debt-list').textContent.includes('800.000'), 'Sisa piutang Mamah Desktop bertambah dari 600.000 menjadi 800.000');
  const addedDeskTx = P.tx[P.tx.length - 1];
  assert.strictEqual(addedDeskTx.t, '-', 'Orang lain berhutang ke saya menghasilkan arus kas keluar (-)');
  assert.strictEqual(addedDeskTx.cat, 'Piutang', 'Kategori tersimpan sebagai Piutang');

  // 4. APK: tidak ada checkbox #m-kas-debt, ada sub-tab ke-3 "Utang", list aktif, & tambah nominal
  w.setShellMode('mobile-app');
  w.switchMobileTab('rincian');
  const recentTitlesMob = Array.from(doc.querySelectorAll('#m-recent-tx .cat-logo')).map((el) => el.getAttribute('title'));
  assert(recentTitlesMob.includes('Utang') && recentTitlesMob.includes('Piutang'), '#m-recent-tx APK harus memakai logo Utang/Piutang');

  w.switchMobileTab('kas');
  assert.strictEqual($('m-kas-debt'), null, 'Checkbox #m-kas-debt harus dihapus di APK');
  const debtTabMob = doc.querySelector('#mobile-app-shell [data-mktype="debt"]');
  assert(debtTabMob, 'Sub-tab ke-3 Utang harus ada di APK');
  click(debtTabMob);
  assert.strictEqual(w.MOB_STATE.kasType, 'debt', 'MOB_STATE.kasType harus "debt"');
  assert.strictEqual($('m-kas-cat-field').style.display, 'none', 'Kategori disembunyikan di sub-tab Utang APK');
  assert.strictEqual($('m-kas-note-wrap').style.display, 'none', 'Catatan/Keterangan disembunyikan di sub-tab Utang APK');
  const debtKindCtrl = $('m-kas-debt-top') || $('m-kas-kind-open');
  assert.ok(debtKindCtrl && debtKindCtrl.style.display !== 'none' && !debtKindCtrl.hidden, 'Panel/tombol Jenis Utang tampil di APK');
  assert.notStrictEqual($('m-kas-debt-name-wrap').style.display, 'none', 'Kolom Nama Orang tetap ada di sub-tab Utang APK');

  const mobKindLabels = Array.from($('m-kas-debt-kind').options).map((o) => o.textContent.trim());
  assert.deepStrictEqual(mobKindLabels, deskKindLabels, 'Opsi Jenis APK harus sama dengan Desktop');

  $('m-kas-debt-kind').value = 'bayar-utang';
  fire($('m-kas-debt-kind'), 'change');
  assert.notStrictEqual($('m-kas-debt-active-wrap').style.display, 'none', 'List Utang & Piutang Aktif tampil saat bayar-utang di APK');
  const pickBudiMob = doc.querySelector('#m-kas-debt-active-list [data-mdebt-pick="Budi"]');
  assert(pickBudiMob, 'Pilihan Budi tampil di list aktif APK');
  click(pickBudiMob);
  assert.strictEqual($('m-kas-debt-name').value, 'Budi', 'Klik pilihan list aktif APK mengisi Nama Orang');

  click($('m-btn-debt-new'));
  assert.strictEqual(w.MOB_STATE.kasType, 'debt', 'Klik + Tambah header APK membuka sub-tab Utang');
  assert.strictEqual($('m-kas-debt-kind').value, 'utang', 'Klik + Tambah header APK memilih Saya berhutang ke orang lain');

  const addBudiMob = doc.querySelector('#m-debt-list [data-mdebt-add="Budi"][data-mkind="utang"]');
  click(addBudiMob);
  assert.strictEqual(w.MOB_STATE.kasType, 'debt', 'Tambah utang Budi APK membuka sub-tab Utang');
  assert.strictEqual($('m-kas-debt-kind').value, 'utang', 'Jenis otomatis utang');
  assert.strictEqual($('m-kas-debt-name').value, 'Budi', 'Nama otomatis Budi');
  $('m-kas-amt').value = '150000';
  fire($('m-kas-amt'), 'input');
  fire($('m-kas-form'), 'submit');
  assert($('m-debt-list').textContent.includes('650rb') || $('m-debt-list').textContent.includes('650.000'), 'Sisa utang Budi APK bertambah dari 500rb menjadi 650rb');
  const addedMobTx = P.tx[P.tx.length - 1];
  assert.strictEqual(addedMobTx.t, '+', 'Saya berhutang ke orang lain menghasilkan arus kas masuk (+)');
  assert.strictEqual(addedMobTx.cat, 'Utang', 'Kategori tersimpan sebagai Utang');

  // 5. Persistensi reload untuk SEMUA 4 jenis (utang, piutang, bayar-utang, bayar-piutang) + Lunas di Desktop & APK
  function reloadState(useSyncUI) {
    const raw = w.localStorage.getItem('rencana-keuangan-v1');
    assert(raw, 'localStorage harus terisi setelah save()');
    w.ALL = w.norm(JSON.parse(raw));
    w.S = w.ALL.data[w.ALL.year];
    if (useSyncUI) w.syncUI();
    else w.renderAll();
    return w.kasLinked();
  }

  function submitDeskDebt(kind, person, amount) {
    click(doc.querySelector('#browser-shell [data-kas-type="debt"]'));
    $('kas-debt-kind').value = kind;
    fire($('kas-debt-kind'), 'change');
    $('kas-debt-person').value = person;
    $('kas-amount').value = String(amount);
    fire($('kas-amount'), 'input');
    const kCardPick = doc.querySelector('#p13-kas-card-picker [data-p13-kas-cid]:not([disabled])');
    if (kCardPick && !kCardPick.classList.contains('is-selected') && kCardPick.getAttribute('aria-checked') !== 'true') click(kCardPick);
    fire($('kas-form'), 'submit');
  }

  async function submitMobDebt(kind, person, amount) {
    click(doc.querySelector('#mobile-app-shell [data-mktype="debt"]'));
    $('m-kas-debt-kind').value = kind;
    fire($('m-kas-debt-kind'), 'change');
    $('m-kas-debt-name').value = person;
    fire($('m-kas-debt-name'), 'input');
    $('m-kas-amt').value = String(amount);
    fire($('m-kas-amt'), 'input');
    const r = $('m-kas-source-card') && $('m-kas-source-card').querySelector('input[type="radio"][name="kasCard"]');
    if (r) { r.checked = true; fire(r, 'change'); }
    await new Promise((res) => setTimeout(res, 35));
    fire($('m-kas-form'), 'submit');
    await new Promise((res) => setTimeout(res, 35));
  }

  // 5a. Desktop: buat & cicil semua 4 jenis dari kondisi bersih lalu reload
  w.setShellMode('browser');
  w.kasLinked().tx = [];
  w.save();
  w.renderAll();

  submitDeskDebt('utang', 'Andi', 500000);
  submitDeskDebt('piutang', 'skincare shopee', 100000);
  submitDeskDebt('bayar-utang', 'Andi', 200000);
  submitDeskDebt('bayar-piutang', 'skincare shopee', 40000);

  for (const tx of w.kasLinked().tx) {
    assert.strictEqual(tx.debt, true, `Desktop tx ${tx.debtKind} harus menyimpan debt === true`);
  }

  const PDeskReload = reloadState(false);
  assert.strictEqual(PDeskReload.tx.length, 4, 'Desktop: semua 4 transaksi bertahan setelah reload');
  for (const tx of PDeskReload.tx) {
    assert.strictEqual(tx.debt, true, `Desktop setelah reload: ${tx.debtKind} tetap debt === true`);
  }
  assert($('debt-list').textContent.includes('Andi'), 'Desktop setelah reload: utang Andi tetap tampil di Utang & Piutang Aktif');
  assert($('debt-list').textContent.includes('300.000'), 'Desktop setelah reload: sisa utang Andi tetap Rp 300.000');
  assert($('debt-list').textContent.includes('skincare shopee'), 'Desktop setelah reload: piutang skincare shopee tetap tampil di Utang & Piutang Aktif');
  assert($('debt-list').textContent.includes('60.000'), 'Desktop setelah reload: sisa piutang skincare shopee tetap Rp 60.000');
  assert($('kas-history-list').textContent.includes('Sisa Rp 60.000'), 'Desktop setelah reload: Riwayat Transaksi tetap menampilkan lencana Sisa');

  // Lunasi skincare shopee via tombol Lunas Desktop (+ konfirmasi #p12-pay-modal) lalu reload
  const payDeskBtn = doc.querySelector('#debt-list [data-debt-pay="skincare shopee"]');
  assert(payDeskBtn, 'Tombol Lunas skincare shopee harus ada di Desktop');
  click(payDeskBtn);
  if ($('p12-pay-modal') && !$('p12-pay-modal').hidden) {
    const cBtn = doc.querySelector('#p12-pay-card-list [data-p12-cid]:not([disabled])');
    if (cBtn && !cBtn.classList.contains('is-selected') && cBtn.getAttribute('aria-checked') !== 'true') click(cBtn);
    click($('p12-pay-confirm'));
  }
  const lunasDeskTx = w.kasLinked().tx[w.kasLinked().tx.length - 1];
  assert.strictEqual(lunasDeskTx.debt, true, 'Transaksi Lunas Desktop harus menyimpan debt === true');
  assert.strictEqual(lunasDeskTx.debtKind, 'bayar-piutang', 'Lunas piutang memakai debtKind bayar-piutang');
  reloadState(false);
  assert(!$('debt-list').textContent.includes('skincare shopee'), 'Desktop setelah reload pasca-Lunas: skincare shopee sudah lunas & tidak aktif');
  assert($('debt-list').textContent.includes('Andi'), 'Desktop setelah reload pasca-Lunas: Andi yang belum lunas masih aktif');

  // 5b. APK: buat & cicil semua 4 jenis dari kondisi bersih lalu reload
  w.setShellMode('mobile-app');
  w.switchMobileTab('kas');
  w.kasLinked().tx = [];
  w.save();
  w.syncUI();

  await submitMobDebt('utang', 'Rina', 400000);
  await submitMobDebt('piutang', 'Toko Bunga', 120000);
  await submitMobDebt('bayar-utang', 'Rina', 150000);
  await submitMobDebt('bayar-piutang', 'Toko Bunga', 20000);

  for (const tx of w.kasLinked().tx) {
    assert.strictEqual(tx.debt, true, `APK tx ${tx.debtKind} harus menyimpan debt === true`);
  }

  const PMobReload = reloadState(true);
  assert.strictEqual(PMobReload.tx.length, 4, 'APK: semua 4 transaksi bertahan setelah reload');
  for (const tx of PMobReload.tx) {
    assert.strictEqual(tx.debt, true, `APK setelah reload: ${tx.debtKind} tetap debt === true`);
  }
  assert($('m-debt-list').textContent.includes('Rina'), 'APK setelah reload: utang Rina tetap tampil di Utang & Piutang Aktif');
  assert($('m-debt-list').textContent.includes('250rb') || $('m-debt-list').textContent.includes('250.000'), 'APK setelah reload: sisa utang Rina tetap 250rb');
  assert($('m-debt-list').textContent.includes('Toko Bunga'), 'APK setelah reload: piutang Toko Bunga tetap tampil di Utang & Piutang Aktif');
  assert($('m-debt-list').textContent.includes('100rb') || $('m-debt-list').textContent.includes('100.000'), 'APK setelah reload: sisa piutang Toko Bunga tetap 100rb');

  const payMobBtn = doc.querySelector('#m-debt-list [data-mdebt-pay="Toko Bunga"]');
  assert(payMobBtn, 'Tombol Lunas Toko Bunga harus ada di APK');
  click(payMobBtn);
  await new Promise((res) => setTimeout(res, 35));
  const rPayMob = $('m-kas-source-card') && $('m-kas-source-card').querySelector('input[type="radio"][name="kasCard"]');
  if (rPayMob) { rPayMob.checked = true; fire(rPayMob, 'change'); }
  await new Promise((res) => setTimeout(res, 35));
  fire($('m-kas-form'), 'submit');
  await new Promise((res) => setTimeout(res, 35));
  const lunasMobTx = w.kasLinked().tx[w.kasLinked().tx.length - 1];
  assert.strictEqual(lunasMobTx.debt, true, 'Transaksi Lunas APK harus menyimpan debt === true');
  reloadState(true);
  assert(!$('m-debt-list').textContent.includes('Toko Bunga'), 'APK setelah reload pasca-Lunas: Toko Bunga sudah lunas & tidak aktif');
  assert($('m-debt-list').textContent.includes('Rina'), 'APK setelah reload pasca-Lunas: Rina masih aktif');

  // 6. Desktop CSS: tombol Lunas (.btn-emerald) memiliki efek hover (box-shadow & border-color) + transisi box-shadow pada .btn
  const desktopCss = fs.readFileSync(path.join(__dirname, '..', '..', 'css', 'desktop.css'), 'utf8');
  const btnRuleMatch = desktopCss.match(/#browser-shell\s+\.btn\s*\{[\s\S]*?\}/);
  assert(btnRuleMatch && /box-shadow/.test(btnRuleMatch[0]), '#browser-shell .btn harus memiliki transisi box-shadow');
  const emeraldHoverMatch = desktopCss.match(/#browser-shell\s+\.btn-emerald:hover[\s\S]*?\{[\s\S]*?\}/);
  assert(emeraldHoverMatch, '#browser-shell .btn-emerald:hover harus terdefinisi di css/desktop.css');
  assert(/box-shadow\s*:/.test(emeraldHoverMatch[0]), '#browser-shell .btn-emerald:hover harus memberi efek box-shadow');
  assert(/border-color\s*:/.test(emeraldHoverMatch[0]), '#browser-shell .btn-emerald:hover harus menegaskan border-color');

  assert.strictEqual(errs.length, 0, 'Tidak boleh ada runtime error: ' + errs.join('; '));
  w.close();
  console.log('OK debt_logo_and_add: sub-tab Utang/Piutang, list aktif, logo seragam, & tombol Tambah Desktop + APK lulus.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
